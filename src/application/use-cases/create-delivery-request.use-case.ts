
import { DeliveryRequest } from "../../domain/entities/delivery-request.entity.js";
import { DeliveryStop } from "../../domain/entities/delivery-stop.entity.js";
import { DeliveryItem } from "../../domain/entities/delivery-item.entity.js";
import { DeliveryRequestStatusHistory } from "../../domain/entities/delivery-request-status-history.entity.js";

import { DeliveryRequestStatus } from "../../domain/enums/delivery-request-status.enum.js";
import { DeliveryStopType } from "../../domain/enums/delivery-stop-type.enum.js";
import { StatusChangeActorType } from "../../domain/enums/status-change-actor-type.enum.js";

import { DeliveryRequestUnitOfWork } from "../../domain/interfaces/delivery-request-unit-of-work.interface.js";
import { ReferenceNumberGenerator } from "../../domain/interfaces/reference-number-generator.interface.js";

export interface CreateDeliveryRequestInput {
  merchantRefNo: string;
  merchantOrderRefNo: string | null;
  specialInstructions: string | null;

  stops: {
    stopType: DeliveryStopType;
    stopSequence: number;
    contactName: string | null;
    contactPhone: string | null;
    addressLine: string;
    city: string | null;
    province: string | null;
    postalCode: string | null;
    countryCode: string | null;
    latitude: number | null;
    longitude: number | null;
    specialInstructions: string | null;
  }[];

  items: {
    externalProductRefNo: string | null;
    itemDescription: string;
    quantity: number;
    weight: number | null;
    length: number | null;
    width: number | null;
    height: number | null;
    declaredValue: number | null;
    specialInstructions: string | null;
  }[];
}

export class CreateDeliveryRequestUseCase {
  constructor(
    private readonly unitOfWork: DeliveryRequestUnitOfWork,
    private readonly referenceNumberGenerator: ReferenceNumberGenerator
  ) {}

  async execute(
    input: CreateDeliveryRequestInput
  ): Promise<DeliveryRequest> {
    if (!input.merchantRefNo.trim()) {
      throw new Error("Merchant reference number is required.");
    }

    if (input.stops.length < 2) {
      throw new Error("At least one pickup and one drop-off stop are required.");
    }

    if (!input.stops.some((stop) => stop.stopType === DeliveryStopType.PICKUP)) {
      throw new Error("At least one pickup stop is required.");
    }

    if (!input.stops.some((stop) => stop.stopType === DeliveryStopType.DROPOFF)) {
      throw new Error("At least one drop-off stop is required.");
    }

    if (input.items.length === 0) {
      throw new Error("At least one delivery item is required.");
    }

    if (
      input.stops.some(
        (stop) => !Number.isInteger(stop.stopSequence) || stop.stopSequence < 1
      )
    ) {
      throw new Error("Stop sequence must be a positive integer.");
    }

    if (input.items.some((item) => item.quantity <= 0)) {
      throw new Error("Item quantity must be greater than zero.");
    }


    const stopSequences = input.stops.map(
      (stop) => stop.stopSequence
    );

    if (new Set(stopSequences).size !== stopSequences.length) {
      throw new Error("Stop sequences must be unique.");
    }

    const pickupStops = input.stops.filter(
      (stop) => stop.stopType === DeliveryStopType.PICKUP
    );

    const dropoffStops = input.stops.filter(
      (stop) => stop.stopType === DeliveryStopType.DROPOFF
    );

    const firstPickupSequence = Math.min(
      ...pickupStops.map((stop) => stop.stopSequence)
    );

    const firstDropoffSequence = Math.min(
      ...dropoffStops.map((stop) => stop.stopSequence)
    );

    if (firstPickupSequence >= firstDropoffSequence) {
      throw new Error("Pickup stops must appear before drop-off stops.");
    }

    if (
      input.items.some(
        (item) => !Number.isInteger(item.quantity) || item.quantity <= 0
      )
    ) {
      throw new Error("Item quantity must be a positive integer.");
    }

    if (
      input.stops.some((stop) => !stop.addressLine.trim())
    ) {
      throw new Error("Stop address line is required.");
    }

    if (
      input.items.some((item) => !item.itemDescription.trim())
    ) {
      throw new Error("Item description is required.");
    }

    if (
      input.items.some((item) =>
        [item.weight, item.length, item.width, item.height, item.declaredValue]
          .some((value) => value !== null && value < 0)
      )
    ) {
      throw new Error(
        "Item weight, dimensions, and declared value cannot be negative."
      );
    }


    const now = new Date();

    const deliveryRequestRefNo =
      await this.referenceNumberGenerator.generate("DR");

    const stopRefNos = await Promise.all(
      input.stops.map(() => this.referenceNumberGenerator.generate("DS"))
    );

    const itemRefNos = await Promise.all(
      input.items.map(() => this.referenceNumberGenerator.generate("DI"))
    );

    const historyRefNo =
      await this.referenceNumberGenerator.generate("RH");

    return this.unitOfWork.execute(async (repositories) => {
      if (input.merchantOrderRefNo) {
        const existingRequest =
          await repositories.deliveryRequests.findByMerchantOrderRefNo(
            input.merchantRefNo,
            input.merchantOrderRefNo
          );

        if (existingRequest) {
          throw new Error(
            "A delivery request already exists for this merchant order reference."
          );
        }
      }

      const deliveryRequest: DeliveryRequest = {
        refNo: deliveryRequestRefNo,
        merchantRefNo: input.merchantRefNo,
        merchantOrderRefNo: input.merchantOrderRefNo,
        currentStatus: DeliveryRequestStatus.DRAFT,
        specialInstructions: input.specialInstructions,
        isActive: true,
        createdOn: now,
        updatedOn: now
      };

      const createdRequest =
        await repositories.deliveryRequests.create(deliveryRequest);

      const stops: DeliveryStop[] = input.stops.map((stop, index) => ({
        refNo: stopRefNos[index],
        deliveryRequestRefNo: deliveryRequestRefNo,
        stopType: stop.stopType,
        stopSequence: stop.stopSequence,
        contactName: stop.contactName,
        contactPhone: stop.contactPhone,
        addressLine: stop.addressLine,
        city: stop.city,
        province: stop.province,
        postalCode: stop.postalCode,
        countryCode: stop.countryCode,
        latitude: stop.latitude,
        longitude: stop.longitude,
        specialInstructions: stop.specialInstructions,
        isActive: true,
        createdOn: now,
        updatedOn: now
      }));

      for (const stop of stops) {
        await repositories.deliveryStops.create(stop);
      }

      const items: DeliveryItem[] = input.items.map((item, index) => ({
        refNo: itemRefNos[index],
        deliveryRequestRefNo: deliveryRequestRefNo,
        externalProductRefNo: item.externalProductRefNo,
        itemDescription: item.itemDescription,
        quantity: item.quantity,
        weight: item.weight,
        length: item.length,
        width: item.width,
        height: item.height,
        declaredValue: item.declaredValue,
        specialInstructions: item.specialInstructions,
        isActive: true,
        createdOn: now,
        updatedOn: now
      }));

      for (const item of items) {
        await repositories.deliveryItems.create(item);
      }

      const history: DeliveryRequestStatusHistory = {
        refNo: historyRefNo,
        deliveryRequestRefNo: deliveryRequestRefNo,
        status: DeliveryRequestStatus.DRAFT,
        remarks: "Delivery request created.",
        changedByType: StatusChangeActorType.SYSTEM,
        changedByRef: null,
        createdOn: now
      };

      await repositories.deliveryRequestStatusHistory.create(history);

      return createdRequest;
    });
  }
}
