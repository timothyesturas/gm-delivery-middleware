import { ShipmentBookingUnitOfWork } from "../../domain/interfaces/shipment-booking-unit-of-work.interface.js";
import { DeliveryQuotationRepository } from "../../domain/interfaces/delivery-quotation-repository.interface.js";
import { CourierConfigurationRepository } from "../../domain/interfaces/courier-configuration-repository.interface.js";
import { CourierProviderRepository } from "../../domain/interfaces/courier-provider-repository.interface.js";
import { ReferenceNumberGenerator } from "../../domain/interfaces/reference-number-generator.interface.js";
import { CourierProviderRegistry } from "../interfaces/courier-provider-registry.interface.js";
import { ShipmentStatus } from "../../domain/enums/shipment-status.enum.js";
import { ShipmentStatusChangeActorType } from "../../domain/enums/shipment-status-change-actor-type.enum.js";
import { ShippingCancellationRequest } from "../../domain/models/shipping-cancellation-request.model.js";

export class CancelShipmentUseCase {
  constructor(
    private readonly quotationRepository: DeliveryQuotationRepository,
    private readonly courierConfigurationRepository: CourierConfigurationRepository,
    private readonly courierProviderRepository: CourierProviderRepository,
    private readonly providerRegistry: CourierProviderRegistry,
    private readonly shipmentBookingUnitOfWork: ShipmentBookingUnitOfWork,
    private readonly referenceNumberGenerator: ReferenceNumberGenerator
  ) {}

  async execute(
    shipmentRefNo: string,
    merchantRefNo: string,
    cancellationReason: string | null
  ) {
    // Validate ownership and current shipment state.
    const shipment = await this.shipmentBookingUnitOfWork.execute(
      async ({ shipments, deliveryRequests }) => {
        const existingShipment =
          await shipments.findByRefNoForUpdate(shipmentRefNo);

        if (!existingShipment || !existingShipment.isActive) {
          throw new Error("Shipment not found.");
        }

        const deliveryRequest = await deliveryRequests.findByRefNo(
          existingShipment.deliveryRequestRefNo
        );

        if (
          !deliveryRequest ||
          !deliveryRequest.isActive ||
          deliveryRequest.merchantRefNo !== merchantRefNo
        ) {
          throw new Error("Shipment not found.");
        }

        const cancellableStatuses = [
          ShipmentStatus.BOOKED,
          ShipmentStatus.PICKUP_ASSIGNED,
          ShipmentStatus.PICKED_UP,
          ShipmentStatus.IN_TRANSIT,
          ShipmentStatus.OUT_FOR_DELIVERY
        ];

        if (!cancellableStatuses.includes(existingShipment.currentStatus)) {
          throw new Error(
            `Shipment cannot be cancelled while its status is ${existingShipment.currentStatus}.`
          );
        }

        return existingShipment;
      }
    );

    const quotation = await this.quotationRepository.findByRefNo(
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

    const provider = await this.courierProviderRepository.findByRefNo(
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

    const request: ShippingCancellationRequest = {
      deliveryRequestRefNo: shipment.deliveryRequestRefNo,
      externalRefNo: shipment.externalRefNo,
      trackingNo: shipment.trackingNo,
      cancellationReason
    };

    // Do not change our shipment status unless the courier confirms.
    const result = await adapter.cancelShipment(request, configuration);

    if (!result.cancelled) {
      throw new Error("Courier provider rejected the cancellation request.");
    }

    return this.shipmentBookingUnitOfWork.execute(
      async ({ shipments, shipmentStatusHistory }) => {
        const currentShipment =
          await shipments.findByRefNoForUpdate(shipmentRefNo);

        if (!currentShipment || !currentShipment.isActive) {
          throw new Error("Shipment not found.");
        }

        if (currentShipment.currentStatus === ShipmentStatus.CANCELLED) {
          return currentShipment;
        }

        const cancellableStatuses = [
          ShipmentStatus.BOOKED,
          ShipmentStatus.PICKUP_ASSIGNED,
          ShipmentStatus.PICKED_UP,
          ShipmentStatus.IN_TRANSIT,
          ShipmentStatus.OUT_FOR_DELIVERY
        ];

        if (!cancellableStatuses.includes(currentShipment.currentStatus)) {
          throw new Error(
            "Shipment status changed while cancellation was being processed."
          );
        }

        const cancelledOn = new Date();

        const savedShipment = await shipments.update({
          ...currentShipment,
          currentStatus: ShipmentStatus.CANCELLED,
          cancelledOn,
          cancellationReason,
          rawResponse: result.rawResponse,
          updatedOn: cancelledOn
        });

        await shipmentStatusHistory.create({
          refNo: await this.referenceNumberGenerator.generate("HH"),
          shipmentRefNo,
          status: ShipmentStatus.CANCELLED,
          remarks:
            cancellationReason ??
            "Shipment successfully cancelled with courier provider.",
          changedByType: ShipmentStatusChangeActorType.COURIER,
          changedByRef: null,
          createdOn: cancelledOn
        });

        return savedShipment;
      }
    );
  }
}