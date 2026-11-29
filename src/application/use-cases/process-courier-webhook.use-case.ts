
import { createHmac, timingSafeEqual } from "node:crypto";
import { CourierConfigurationRepository } from "../../domain/interfaces/courier-configuration-repository.interface.js";
import { CourierProviderRepository } from "../../domain/interfaces/courier-provider-repository.interface.js";
import { SecretResolver } from "../../domain/interfaces/secret-resolver.interface.js";
import { CourierWebhookUnitOfWork } from "../../domain/interfaces/courier-webhook-unit-of-work.interface.js";
import { ReferenceNumberGenerator } from "../../domain/interfaces/reference-number-generator.interface.js";
import { ShipmentStatus } from "../../domain/enums/shipment-status.enum.js";
import { ShipmentStatusChangeActorType } from "../../domain/enums/shipment-status-change-actor-type.enum.js";
import { CourierWebhookPayload } from "../../domain/models/courier-webhook-payload.model.js";

interface WebhookResult {
  duplicate: boolean;
  processed: boolean;
  message: string;
  shipmentRefNo: string | null;
}

export class ProcessCourierWebhookUseCase {
  constructor(
    private readonly configurationRepository: CourierConfigurationRepository,
    private readonly providerRepository: CourierProviderRepository,
    private readonly secretResolver: SecretResolver,
    private readonly unitOfWork: CourierWebhookUnitOfWork,
    private readonly referenceNumberGenerator: ReferenceNumberGenerator
  ) {}

  private verifySignature(
    rawBody: Buffer,
    signature: string,
    secret: string
  ): boolean {
    const expected = createHmac("sha256", secret)
      .update(rawBody)
      .digest("hex");

    const supplied = signature.startsWith("sha256=")
      ? signature.slice(7)
      : signature;

    if (!/^[a-fA-F0-9]{64}$/.test(supplied)) {
      return false;
    }

    const expectedBuffer = Buffer.from(expected, "hex");
    const suppliedBuffer = Buffer.from(supplied, "hex");

    return (
      expectedBuffer.length === suppliedBuffer.length &&
      timingSafeEqual(expectedBuffer, suppliedBuffer)
    );
  }

  private parsePayload(rawBody: Buffer): CourierWebhookPayload {
    let value: unknown;

    try {
      value = JSON.parse(rawBody.toString("utf8"));
    } catch {
      throw new Error("Invalid webhook JSON payload.");
    }

    if (!value || typeof value !== "object" || Array.isArray(value)) {
      throw new Error("Invalid webhook payload.");
    }

    const payload = value as Record<string, unknown>;
    const statuses = Object.values(ShipmentStatus) as string[];

    if (
      typeof payload.eventId !== "string" ||
      !payload.eventId.trim() ||
      payload.eventId.length > 255
    ) {
      throw new Error("A valid eventId is required.");
    }

    if (
      typeof payload.eventType !== "string" ||
      !payload.eventType.trim() ||
      payload.eventType.length > 100
    ) {
      throw new Error("A valid eventType is required.");
    }

    if (
      typeof payload.status !== "string" ||
      !statuses.includes(payload.status)
    ) {
      throw new Error("Invalid shipment status in webhook payload.");
    }

    const trackingNo =
      typeof payload.trackingNo === "string" && payload.trackingNo.trim()
        ? payload.trackingNo.trim()
        : null;

    const externalRefNo =
      typeof payload.externalRefNo === "string" &&
      payload.externalRefNo.trim()
        ? payload.externalRefNo.trim()
        : null;

    if (!trackingNo && !externalRefNo) {
      throw new Error("A trackingNo or externalRefNo is required.");
    }

    const validateDate = (value: unknown, field: string): string | null => {
      if (value === null || value === undefined) return null;

      if (
        typeof value !== "string" ||
        Number.isNaN(Date.parse(value))
      ) {
        throw new Error(`Invalid ${field} value.`);
      }

      return value;
    };

    return {
      eventId: payload.eventId.trim(),
      eventType: payload.eventType.trim(),
      trackingNo,
      externalRefNo,
      status: payload.status as ShipmentStatus,
      statusDescription:
        typeof payload.statusDescription === "string"
          ? payload.statusDescription.slice(0, 1000)
          : null,
      actualPickupOn: validateDate(
        payload.actualPickupOn,
        "actualPickupOn"
      ),
      actualDeliveryOn: validateDate(
        payload.actualDeliveryOn,
        "actualDeliveryOn"
      )
    };
  }

  private canApplyStatus(
    current: ShipmentStatus,
    incoming: ShipmentStatus
  ): boolean {
    if (current === incoming) return true;

    const terminalStatuses = [
      ShipmentStatus.DELIVERED,
      ShipmentStatus.FAILED,
      ShipmentStatus.CANCELLED,
      ShipmentStatus.RETURNED
    ];

    if (terminalStatuses.includes(current)) return false;

    const ranks: Partial<Record<ShipmentStatus, number>> = {
      [ShipmentStatus.PENDING_BOOKING]: 0,
      [ShipmentStatus.BOOKED]: 1,
      [ShipmentStatus.PICKUP_ASSIGNED]: 2,
      [ShipmentStatus.PICKED_UP]: 3,
      [ShipmentStatus.IN_TRANSIT]: 4,
      [ShipmentStatus.OUT_FOR_DELIVERY]: 5,
      [ShipmentStatus.DELIVERED]: 6
    };

    if (
      incoming === ShipmentStatus.FAILED ||
      incoming === ShipmentStatus.CANCELLED ||
      incoming === ShipmentStatus.RETURNED
    ) {
      return true;
    }

    const currentRank = ranks[current];
    const incomingRank = ranks[incoming];

    return (
      currentRank !== undefined &&
      incomingRank !== undefined &&
      incomingRank > currentRank
    );
  }

  async execute(
    courierConfigurationRefNo: string,
    signature: string,
    rawBody: Buffer
  ): Promise<WebhookResult> {
    const configuration =
      await this.configurationRepository.findByRefNo(
        courierConfigurationRefNo
      );

    if (!configuration || !configuration.isActive) {
      throw new Error("Courier configuration not found.");
    }

    if (!configuration.webhookSecretReference) {
      throw new Error("Webhook secret is not configured.");
    }

    const provider = await this.providerRepository.findByRefNo(
      configuration.courierProviderRefNo
    );

    if (!provider || !provider.isActive) {
      throw new Error("Courier provider is unavailable.");
    }

    const secret = await this.secretResolver.resolve(
      configuration.webhookSecretReference
    );

    if (!this.verifySignature(rawBody, signature, secret)) {
      throw new Error("Invalid courier webhook signature.");
    }

    const payload = this.parsePayload(rawBody);

    return this.unitOfWork.execute(async (repositories) => {
      const receivedOn = new Date();

      const event = await repositories.events.createIfNotExists({
        refNo: await this.referenceNumberGenerator.generate("WE"),
        courierConfigurationRefNo,
        externalEventId: payload.eventId,
        eventType: payload.eventType,
        shipmentRefNo: null,
        processingStatus: "RECEIVED",
        payload,
        errorMessage: null,
        receivedOn,
        processedOn: null,
        isActive: true,
        createdOn: receivedOn,
        updatedOn: receivedOn
      });

      if (!event) {
        return {
          duplicate: true,
          processed: true,
          message: "Webhook event was already received.",
          shipmentRefNo: null
        };
      }

      const matchedShipment = payload.trackingNo
        ? await repositories.shipments.findByTrackingNo(payload.trackingNo)
        : await repositories.shipments.findByExternalRefNo(
            payload.externalRefNo!
          );

      if (!matchedShipment || !matchedShipment.isActive) {
        await repositories.events.update({
          ...event,
          processingStatus: "FAILED",
          errorMessage: "No active shipment matched the supplied reference.",
          processedOn: new Date()
        });

        return {
          duplicate: false,
          processed: false,
          message: "No matching active shipment was found.",
          shipmentRefNo: null
        };
      }

      const shipment = await repositories.shipments.findByRefNoForUpdate(
        matchedShipment.refNo
      );

      if (!shipment || !shipment.isActive) {
        await repositories.events.update({
          ...event,
          processingStatus: "FAILED",
          errorMessage: "Shipment became unavailable during processing.",
          processedOn: new Date()
        });

        return {
          duplicate: false,
          processed: false,
          message: "Shipment is unavailable.",
          shipmentRefNo: null
        };
      }

      const quotation = await repositories.quotations.findByRefNo(
        shipment.deliveryQuotationRefNo
      );

      if (
        !quotation ||
        quotation.courierConfigurationRefNo !== courierConfigurationRefNo
      ) {
        await repositories.events.update({
          ...event,
          shipmentRefNo: shipment.refNo,
          processingStatus: "FAILED",
          errorMessage: "Shipment does not belong to this courier configuration.",
          processedOn: new Date()
        });

        return {
          duplicate: false,
          processed: false,
          message: "Shipment does not belong to this courier configuration.",
          shipmentRefNo: shipment.refNo
        };
      }

      const now = new Date();
      const statusChanged = shipment.currentStatus !== payload.status;

      if (!this.canApplyStatus(shipment.currentStatus, payload.status)) {
        await repositories.events.update({
          ...event,
          shipmentRefNo: shipment.refNo,
          processingStatus: "PROCESSED",
          errorMessage: "Ignored an outdated or terminal shipment status update.",
          processedOn: now
        });

        return {
          duplicate: false,
          processed: true,
          message: "Webhook accepted; outdated status update ignored.",
          shipmentRefNo: shipment.refNo
        };
      }

      const updatedShipment = await repositories.shipments.update({
        ...shipment,
        currentStatus: payload.status,
        actualPickupOn: payload.actualPickupOn
          ? new Date(payload.actualPickupOn)
          : shipment.actualPickupOn,
        actualDeliveryOn: payload.actualDeliveryOn
          ? new Date(payload.actualDeliveryOn)
          : shipment.actualDeliveryOn,
        cancelledOn:
          payload.status === ShipmentStatus.CANCELLED
            ? shipment.cancelledOn ?? now
            : shipment.cancelledOn,
        rawResponse: payload,
        updatedOn: now
      });

      if (statusChanged) {
        await repositories.shipmentStatusHistory.create({
          refNo: await this.referenceNumberGenerator.generate("HH"),
          shipmentRefNo: shipment.refNo,
          status: payload.status,
          remarks:
            payload.statusDescription ??
            `Courier webhook reported shipment status ${payload.status}.`,
          changedByType: ShipmentStatusChangeActorType.COURIER,
          changedByRef: null,
          createdOn: now
        });
      }

      await repositories.events.update({
        ...event,
        shipmentRefNo: shipment.refNo,
        processingStatus: "PROCESSED",
        errorMessage: null,
        processedOn: now
      });

      return {
        duplicate: false,
        processed: true,
        message: statusChanged
          ? "Courier webhook processed successfully."
          : "Courier webhook received; shipment status was unchanged.",
        shipmentRefNo: updatedShipment?.refNo ?? shipment.refNo
      };
    });
  }
}
