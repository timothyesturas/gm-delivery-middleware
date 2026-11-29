
import { Shipment } from "../../domain/entities/shipment.entity.js";
import { ShipmentStatusHistory } from "../../domain/entities/shipment-status-history.entity.js";

import { ShipmentRepository } from "../../domain/interfaces/shipment-repository.interface.js";
import { DeliveryRequestRepository } from "../../domain/interfaces/delivery-request-repository.interface.js";
import { DeliveryQuotationRepository } from "../../domain/interfaces/delivery-quotation-repository.interface.js";
import { CourierConfigurationRepository } from "../../domain/interfaces/courier-configuration-repository.interface.js";
import { CourierProviderRepository } from "../../domain/interfaces/courier-provider-repository.interface.js";
import { ShipmentTrackingUnitOfWork } from "../../domain/interfaces/shipment-tracking-unit-of-work.interface.js";
import { ReferenceNumberGenerator } from "../../domain/interfaces/reference-number-generator.interface.js";

import { CourierProviderRegistry } from "../interfaces/courier-provider-registry.interface.js";

import { ShipmentStatus } from "../../domain/enums/shipment-status.enum.js";
import { ShipmentStatusChangeActorType } from "../../domain/enums/shipment-status-change-actor-type.enum.js";

import { ShippingTrackingRequest } from "../../domain/models/shipping-tracking-request.model.js";
import { ShippingTrackingResult } from "../../domain/models/shipping-tracking-result.model.js";

export class TrackShipmentUseCase {
  constructor(
    private readonly shipmentRepository: ShipmentRepository,
    private readonly deliveryRequestRepository: DeliveryRequestRepository,
    private readonly deliveryQuotationRepository: DeliveryQuotationRepository,
    private readonly courierConfigurationRepository: CourierConfigurationRepository,
    private readonly courierProviderRepository: CourierProviderRepository,
    private readonly providerRegistry: CourierProviderRegistry,
    private readonly shipmentTrackingUnitOfWork: ShipmentTrackingUnitOfWork,
    private readonly referenceNumberGenerator: ReferenceNumberGenerator
  ) {}

  async executeByShipmentRefNo(
    shipmentRefNo: string,
    merchantRefNo: string
  ): Promise<Shipment> {
    const shipment =
      await this.shipmentRepository.findByRefNo(shipmentRefNo);

    return this.track(shipment, merchantRefNo);
  }

  async executeByTrackingNo(
    trackingNo: string,
    merchantRefNo: string
  ): Promise<Shipment> {
    const shipment =
      await this.shipmentRepository.findByTrackingNo(trackingNo);

    return this.track(shipment, merchantRefNo);
  }

  private async track(
    shipment: Shipment | null,
    merchantRefNo: string
  ): Promise<Shipment> {
    if (!shipment || !shipment.isActive) {
      throw new Error("Shipment not found.");
    }

    const deliveryRequest =
      await this.deliveryRequestRepository.findByRefNo(
        shipment.deliveryRequestRefNo
      );

    if (
      !deliveryRequest ||
      !deliveryRequest.isActive ||
      deliveryRequest.merchantRefNo !== merchantRefNo
    ) {
      throw new Error("Shipment not found.");
    }

    const terminalStatuses: ShipmentStatus[] = [
      ShipmentStatus.DELIVERED,
      ShipmentStatus.FAILED,
      ShipmentStatus.CANCELLED,
      ShipmentStatus.RETURNED
    ];

    if (terminalStatuses.includes(shipment.currentStatus)) {
      throw new Error(
        `Shipment tracking is unavailable for status ${shipment.currentStatus}.`
      );
    }

    if (!shipment.externalRefNo && !shipment.trackingNo) {
      throw new Error("Shipment has no courier tracking reference.");
    }

    const quotation =
      await this.deliveryQuotationRepository.findByRefNo(
        shipment.deliveryQuotationRefNo
      );

    if (!quotation) {
      throw new Error("Shipment quotation not found.");
    }

    const configuration =
      await this.courierConfigurationRepository.findByRefNo(
        quotation.courierConfigurationRefNo
      );

    if (!configuration || !configuration.isActive) {
      throw new Error("Courier configuration is unavailable.");
    }

    const provider =
      await this.courierProviderRepository.findByRefNo(
        configuration.courierProviderRefNo
      );

    if (!provider || !provider.isActive) {
      throw new Error("Courier provider is unavailable.");
    }

    const adapter = this.providerRegistry.getProvider(provider.code);

    if (!adapter) {
      throw new Error(
        `Courier adapter ${provider.code} is not registered.`
      );
    }

    const trackingRequest: ShippingTrackingRequest = {
      deliveryRequestRefNo: shipment.deliveryRequestRefNo,
      externalRefNo: shipment.externalRefNo,
      trackingNo: shipment.trackingNo
    };

    const trackingResult = await adapter.trackShipment(
      trackingRequest,
      configuration
    );

    this.validateTrackingResult(trackingResult);

    return this.shipmentTrackingUnitOfWork.execute(
      async (repositories) => {
        const currentShipment =
          await repositories.shipments.findByRefNoForUpdate(
            shipment.refNo
          );

        if (!currentShipment || !currentShipment.isActive) {
          throw new Error("Shipment not found.");
        }

        if (
          terminalStatuses.includes(currentShipment.currentStatus)
        ) {
          throw new Error(
            "Shipment has already reached a terminal status."
          );
        }

        const previousStatus = currentShipment.currentStatus;
        const nextStatus = trackingResult.currentStatus;

        if (
          previousStatus !== nextStatus &&
          !this.isAllowedTransition(previousStatus, nextStatus)
        ) {
          throw new Error(
            `Invalid shipment status transition: ${previousStatus} to ${nextStatus}.`
          );
        }

        const now = new Date();

        const updatedShipment: Shipment = {
          ...currentShipment,
          currentStatus: nextStatus,
          actualPickupOn:
            trackingResult.actualPickupOn ??
            currentShipment.actualPickupOn,
          actualDeliveryOn:
            trackingResult.actualDeliveryOn ??
            currentShipment.actualDeliveryOn,
          rawResponse: trackingResult.rawResponse,
          updatedOn: now
        };

        const savedShipment =
          await repositories.shipments.update(updatedShipment);

        if (!savedShipment) {
          throw new Error("Failed to update shipment tracking.");
        }

        // Only create history when the status actually changes.
        if (previousStatus !== nextStatus) {
          const history: ShipmentStatusHistory = {
            refNo: await this.referenceNumberGenerator.generate("HH"),
            shipmentRefNo: savedShipment.refNo,
            status: nextStatus,
            remarks:
              trackingResult.statusDescription ??
              `Shipment status updated to ${nextStatus}.`,
            changedByType: ShipmentStatusChangeActorType.COURIER,
            changedByRef: null,
            createdOn: now
          };

          await repositories.shipmentStatusHistory.create(history);
        }

        return savedShipment;
      }
    );
  }

  private validateTrackingResult(
    result: ShippingTrackingResult
  ): void {
    if (
      !result ||
      !Object.values(ShipmentStatus).includes(result.currentStatus)
    ) {
      throw new Error("Courier returned an invalid tracking status.");
    }

    for (const date of [
      result.actualPickupOn,
      result.actualDeliveryOn
    ]) {
      if (
        date !== null &&
        (!(date instanceof Date) || Number.isNaN(date.getTime()))
      ) {
        throw new Error("Courier returned an invalid tracking date.");
      }
    }
  }

  private isAllowedTransition(
    current: ShipmentStatus,
    next: ShipmentStatus
  ): boolean {
    const allowedTransitions: Record<
      ShipmentStatus,
      readonly ShipmentStatus[]
    > = {
      [ShipmentStatus.PENDING_BOOKING]: [
        ShipmentStatus.BOOKED,
        ShipmentStatus.FAILED,
        ShipmentStatus.CANCELLED
      ],
      [ShipmentStatus.BOOKED]: [
        ShipmentStatus.PICKUP_ASSIGNED,
        ShipmentStatus.PICKED_UP,
        ShipmentStatus.IN_TRANSIT,
        ShipmentStatus.OUT_FOR_DELIVERY,
        ShipmentStatus.DELIVERED,
        ShipmentStatus.FAILED,
        ShipmentStatus.CANCELLED,
        ShipmentStatus.RETURNED
      ],
      [ShipmentStatus.PICKUP_ASSIGNED]: [
        ShipmentStatus.PICKED_UP,
        ShipmentStatus.IN_TRANSIT,
        ShipmentStatus.FAILED,
        ShipmentStatus.CANCELLED
      ],
      [ShipmentStatus.PICKED_UP]: [
        ShipmentStatus.IN_TRANSIT,
        ShipmentStatus.OUT_FOR_DELIVERY,
        ShipmentStatus.DELIVERED,
        ShipmentStatus.FAILED,
        ShipmentStatus.RETURNED
      ],
      [ShipmentStatus.IN_TRANSIT]: [
        ShipmentStatus.OUT_FOR_DELIVERY,
        ShipmentStatus.DELIVERED,
        ShipmentStatus.FAILED,
        ShipmentStatus.RETURNED
      ],
      [ShipmentStatus.OUT_FOR_DELIVERY]: [
        ShipmentStatus.DELIVERED,
        ShipmentStatus.FAILED,
        ShipmentStatus.RETURNED
      ],
      [ShipmentStatus.DELIVERED]: [],
      [ShipmentStatus.FAILED]: [],
      [ShipmentStatus.CANCELLED]: [],
      [ShipmentStatus.RETURNED]: []
    };

    return allowedTransitions[current].includes(next);
  }
}
