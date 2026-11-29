
import { DeliveryStopRepository } from "../../domain/interfaces/delivery-stop-repository.interface.js";
import { DeliveryItemRepository } from "../../domain/interfaces/delivery-item-repository.interface.js";
import { CourierConfigurationRepository } from "../../domain/interfaces/courier-configuration-repository.interface.js";
import { CourierProviderRepository } from "../../domain/interfaces/courier-provider-repository.interface.js";
import { CourierProviderRegistry } from "../interfaces/courier-provider-registry.interface.js";
import { ShipmentBookingUnitOfWork } from "../../domain/interfaces/shipment-booking-unit-of-work.interface.js";
import { ReferenceNumberGenerator } from "../../domain/interfaces/reference-number-generator.interface.js";

import { Shipment } from "../../domain/entities/shipment.entity.js";
import { ShipmentStatusHistory } from "../../domain/entities/shipment-status-history.entity.js";

import { DeliveryRequestStatus } from "../../domain/enums/delivery-request-status.enum.js";
import { QuotationStatus } from "../../domain/enums/quotation-status.enum.js";
import { ShipmentStatus } from "../../domain/enums/shipment-status.enum.js";
import { ShipmentStatusChangeActorType } from "../../domain/enums/shipment-status-change-actor-type.enum.js";

import { ShippingShipmentResult } from "../../domain/models/shipping-shipment-result.model.js";
import { ShippingShipmentRequestMapper } from "../mappers/shipping-shipment-request.mapper.js";

export class CreateShipmentUseCase {
  constructor(
    private readonly deliveryStopRepository: DeliveryStopRepository,
    private readonly deliveryItemRepository: DeliveryItemRepository,
    private readonly courierConfigurationRepository: CourierConfigurationRepository,
    private readonly courierProviderRepository: CourierProviderRepository,
    private readonly providerRegistry: CourierProviderRegistry,
    private readonly shipmentBookingUnitOfWork: ShipmentBookingUnitOfWork,
    private readonly referenceNumberGenerator: ReferenceNumberGenerator,
    private readonly shipmentRequestMapper: ShippingShipmentRequestMapper
  ) {}

  async execute(
    deliveryRequestRefNo: string,
    deliveryQuotationRefNo: string,
    authenticatedMerchantRefNo: string
  ): Promise<Shipment> {

    // 1. Validate the request and selected quotation.
    // Create the pending shipment inside one transaction.

    const bookingData =
      await this.shipmentBookingUnitOfWork.execute(
        async (repositories) => {
          const deliveryRequest =
            await repositories.deliveryRequests.findByRefNoForUpdate(
              deliveryRequestRefNo
            );

          if (
            !deliveryRequest ||
            !deliveryRequest.isActive ||
            deliveryRequest.merchantRefNo !== authenticatedMerchantRefNo
          ) {
            throw new Error("Delivery request not found.");
          }

          if (
            deliveryRequest.currentStatus !== DeliveryRequestStatus.CONFIRMED
          ) {
            throw new Error(
              "Only confirmed delivery requests can be booked."
            );
          }

          // Prevent duplicate shipment bookings.
          const existingShipment =
            await repositories.shipments.findByDeliveryRequestRefNo(
              deliveryRequestRefNo
            );

          if (existingShipment) {
            throw new Error(
              "A shipment already exists for this delivery request."
            );
          }

          // Verify the buyer-selected quotation.
          const quotation =
            await repositories.quotations.findByRefNo(
              deliveryQuotationRefNo
            );

          if (
            !quotation ||
            !quotation.isActive ||
            quotation.deliveryRequestRefNo !== deliveryRequestRefNo ||
            quotation.currentStatus !== QuotationStatus.SELECTED
          ) {
            throw new Error(
              "The selected delivery quotation was not found."
            );
          }

          if (
            quotation.validUntil &&
            quotation.validUntil.getTime() <= Date.now()
          ) {
            throw new Error("The selected quotation has expired.");
          }

          const now = new Date();

          const shipment: Shipment = {
            refNo: await this.referenceNumberGenerator.generate("SH"),
            deliveryRequestRefNo,
            deliveryQuotationRefNo: quotation.refNo,
            externalRefNo: null,
            trackingNo: null,
            currentStatus: ShipmentStatus.PENDING_BOOKING,
            bookedAmount: quotation.quotedAmount,
            currencyCode: quotation.currencyCode,
            bookedOn: null,
            estimatedPickupOn: quotation.estimatedPickupOn,
            estimatedDeliveryOn: quotation.estimatedDeliveryOn,
            actualPickupOn: null,
            actualDeliveryOn: null,
            cancelledOn: null,
            cancellationReason: null,
            rawResponse: null,
            isActive: true,
            createdOn: now,
            updatedOn: now
          };

          const savedShipment =
            await repositories.shipments.create(shipment);

          const history: ShipmentStatusHistory = {
            refNo: await this.referenceNumberGenerator.generate("HH"),
            shipmentRefNo: savedShipment.refNo,
            status: ShipmentStatus.PENDING_BOOKING,
            remarks: "Shipment booking initiated.",
            changedByType: ShipmentStatusChangeActorType.SYSTEM,
            changedByRef: null,
            createdOn: now
          };

          await repositories.shipmentStatusHistory.create(history);

          return {
            deliveryRequest,
            quotation,
            shipment: savedShipment
          };
        }
      );

    // 2. Call the courier outside the database transaction.
    // Any failure here will be recorded against the pending shipment.

    let courierResult: ShippingShipmentResult;

    try {
      const configuration =
        await this.courierConfigurationRepository.findByRefNo(
          bookingData.quotation.courierConfigurationRefNo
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

      const [stops, items] = await Promise.all([
        this.deliveryStopRepository.findAllByDeliveryRequestRefNo(
          deliveryRequestRefNo
        ),
        this.deliveryItemRepository.findAllByDeliveryRequestRefNo(
          deliveryRequestRefNo
        )
      ]);

      const activeStops = stops.filter((stop) => stop.isActive);
      const activeItems = items.filter((item) => item.isActive);

      if (activeStops.length === 0 || activeItems.length === 0) {
        throw new Error(
          "Delivery request must have active stops and items."
        );
      }

      const shippingRequest = this.shipmentRequestMapper.toModel(
        bookingData.deliveryRequest,
        activeStops,
        activeItems,
        bookingData.quotation
      );

      courierResult = await adapter.createShipment(
        shippingRequest,
        configuration
      );

      if (
        !Number.isFinite(courierResult.bookedAmount) ||
        courierResult.bookedAmount < 0 ||
        !courierResult.currencyCode?.trim()
      ) {
        throw new Error(
          "Courier returned invalid shipment booking data."
        );
      }
    } catch (error) {
      // 3. Record courier booking failure.
      const failedOn = new Date();

      const failedShipment: Shipment = {
        ...bookingData.shipment,
        currentStatus: ShipmentStatus.FAILED,
        rawResponse: {
          error:
            error instanceof Error
              ? error.message
              : "Unknown courier booking error."
        },
        updatedOn: failedOn
      };

      await this.shipmentBookingUnitOfWork.execute(
        async (repositories) => {
          const savedShipment =
            await repositories.shipments.update(failedShipment);

          if (!savedShipment) {
            throw new Error(
              "Failed to update shipment booking status."
            );
          }

          const history: ShipmentStatusHistory = {
            refNo: await this.referenceNumberGenerator.generate("HH"),
            shipmentRefNo: savedShipment.refNo,
            status: ShipmentStatus.FAILED,
            remarks: "Courier shipment booking failed.",
            changedByType: ShipmentStatusChangeActorType.SYSTEM,
            changedByRef: null,
            createdOn: failedOn
          };

          await repositories.shipmentStatusHistory.create(history);
        }
      );

      throw new Error(
        error instanceof Error
          ? error.message
          : "Courier shipment booking failed."
      );
    }

    // 4. Save the successful courier booking response.
    const bookedOn = new Date();

    const bookedShipment: Shipment = {
      ...bookingData.shipment,
      externalRefNo: courierResult.externalRefNo,
      trackingNo: courierResult.trackingNo,
      currentStatus: ShipmentStatus.BOOKED,
      bookedAmount: courierResult.bookedAmount,
      currencyCode: courierResult.currencyCode,
      bookedOn,
      estimatedPickupOn: courierResult.estimatedPickupOn,
      estimatedDeliveryOn: courierResult.estimatedDeliveryOn,
      rawResponse: courierResult.rawResponse,
      updatedOn: bookedOn
    };

    // Shipment update and status history are atomic.
    return this.shipmentBookingUnitOfWork.execute(
      async (repositories) => {
        const savedShipment =
          await repositories.shipments.update(bookedShipment);

        if (!savedShipment) {
          throw new Error("Failed to save booked shipment.");
        }

        const history: ShipmentStatusHistory = {
          refNo: await this.referenceNumberGenerator.generate("HH"),
          shipmentRefNo: savedShipment.refNo,
          status: ShipmentStatus.BOOKED,
          remarks: "Shipment successfully booked with courier provider.",
          changedByType: ShipmentStatusChangeActorType.COURIER,
          changedByRef: null,
          createdOn: bookedOn
        };

        await repositories.shipmentStatusHistory.create(history);

        return savedShipment;
      }
    );
  }
}
