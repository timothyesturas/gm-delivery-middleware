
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

interface LalamoveCredentials {
  apiKey: string;
  apiSecret: string;
}

export class ProcessCourierWebhookUseCase {
  constructor(
    private readonly configurationRepository: CourierConfigurationRepository,
    private readonly providerRepository: CourierProviderRepository,
    private readonly secretResolver: SecretResolver,
    private readonly unitOfWork: CourierWebhookUnitOfWork,
    private readonly referenceNumberGenerator: ReferenceNumberGenerator
  ) { }

  private asRecord(
    value: unknown
  ): Record<string, unknown> | null {
    if (
      typeof value === "object" &&
      value !== null &&
      !Array.isArray(value)
    ) {
      return value as Record<string, unknown>;
    }

    return null;
  }

  private parseJson(rawBody: Buffer): Record<string, unknown> {
    let value: unknown;

    try {
      value = JSON.parse(rawBody.toString("utf8"));
    } catch {
      throw new Error("Invalid webhook JSON payload.");
    }

    const record = this.asRecord(value);

    if (!record) {
      throw new Error("Invalid webhook payload.");
    }

    return record;
  }

  private verifyGenericSignature(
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

  private parseLalamoveCredentials(
    secret: string
  ): LalamoveCredentials {
    let value: unknown;

    try {
      value = JSON.parse(secret);
    } catch {
      throw new Error(
        "Lalamove credentials must be configured as valid JSON."
      );
    }

    const credentials = this.asRecord(value);

    if (
      !credentials ||
      typeof credentials.apiKey !== "string" ||
      typeof credentials.apiSecret !== "string" ||
      !credentials.apiKey.trim() ||
      !credentials.apiSecret.trim()
    ) {
      throw new Error(
        "Lalamove API key or API secret is missing."
      );
    }

    return {
      apiKey: credentials.apiKey,
      apiSecret: credentials.apiSecret
    };
  }

  private verifyLalamoveSignature(
    payload: Record<string, unknown>,
    requestPath: string,
    credentials: LalamoveCredentials
  ): boolean {
    if (
      typeof payload.apiKey !== "string" ||
      payload.apiKey !== credentials.apiKey
    ) {
      return false;
    }

    const timestamp = payload.timestamp;
    const suppliedSignature = payload.signature;
    const data = this.asRecord(payload.data);

    if (
      (typeof timestamp !== "string" &&
        typeof timestamp !== "number") ||
      !/^\d+$/.test(String(timestamp)) ||
      typeof suppliedSignature !== "string" ||
      !/^[a-fA-F0-9]{64}$/.test(suppliedSignature) ||
      !data
    ) {
      return false;
    }

    const body = JSON.stringify(data);

    const rawSignature = [
      String(timestamp),
      "POST",
      requestPath,
      "",
      body
    ].join("\r\n");

    // const expectedSignature = createHmac(
    //   "sha256",
    //   credentials.apiSecret
    // )
    //   .update(rawSignature, "utf8")
    //   .digest("hex");

    // const expectedBuffer = Buffer.from(
    //   expectedSignature,
    //   "hex"
    // );

    // const suppliedBuffer = Buffer.from(
    //   suppliedSignature,
    //   "hex"
    // );

    // return (
    //   expectedBuffer.length === suppliedBuffer.length &&
    //   timingSafeEqual(expectedBuffer, suppliedBuffer)
    // );

    const expectedSignature = createHmac(
      "sha256",
      credentials.apiSecret
    )
      .update(rawSignature, "utf8")
      .digest();

    const suppliedBuffer = Buffer.from(
      suppliedSignature,
      "hex"
    );

    const signatureMatches =
      suppliedBuffer.length === expectedSignature.length &&
      timingSafeEqual(expectedSignature, suppliedBuffer);

    console.log("[Lalamove Webhook Diagnostic]", {
      apiKeyMatches: payload.apiKey === credentials.apiKey,
      requestPath,
      timestamp,
      bodyLength: Buffer.byteLength(body, "utf8"),
      suppliedSignatureLength: suppliedSignature.length,
      signatureMatches
    });


    const pathCandidates = [
      requestPath,
      "/api/v1/webhooks/couriers/CCF202611270003",
      "/webhooks/couriers/CCF202611270003"
    ];

    const pathResults = pathCandidates.map((path) => {
      const candidateRawSignature = [
        String(timestamp),
        "POST",
        path,
        "",
        body
      ].join("\n");

      const candidateSignature = createHmac(
        "sha256",
        credentials.apiSecret
      )
        .update(candidateRawSignature, "utf8")
        .digest("hex");

      return {
        path,
        matches:
          candidateSignature.length === suppliedSignature.length &&
          timingSafeEqual(
            Buffer.from(candidateSignature, "hex"),
            Buffer.from(suppliedSignature, "hex")
          )
      };
    });

    console.log("[Lalamove Path Diagnostic]", pathResults);

    return signatureMatches;
  }

  private validateDate(
    value: unknown,
    field: string
  ): string | null {
    if (value === null || value === undefined) {
      return null;
    }

    if (
      typeof value !== "string" ||
      Number.isNaN(Date.parse(value))
    ) {
      throw new Error(`Invalid ${field} value.`);
    }

    return value;
  }

  private parseGenericPayload(
    payload: Record<string, unknown>
  ): CourierWebhookPayload {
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
      throw new Error(
        "Invalid shipment status in webhook payload."
      );
    }

    const trackingNo =
      typeof payload.trackingNo === "string" &&
        payload.trackingNo.trim()
        ? payload.trackingNo.trim()
        : null;

    const externalRefNo =
      typeof payload.externalRefNo === "string" &&
        payload.externalRefNo.trim()
        ? payload.externalRefNo.trim()
        : null;

    if (!trackingNo && !externalRefNo) {
      throw new Error(
        "A trackingNo or externalRefNo is required."
      );
    }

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
      actualPickupOn: this.validateDate(
        payload.actualPickupOn,
        "actualPickupOn"
      ),
      actualDeliveryOn: this.validateDate(
        payload.actualDeliveryOn,
        "actualDeliveryOn"
      )
    };
  }

  private parseLalamovePayload(
    payload: Record<string, unknown>
  ): CourierWebhookPayload {
    if (
      typeof payload.eventId !== "string" ||
      !payload.eventId.trim() ||
      payload.eventId.length > 255
    ) {
      throw new Error("A valid Lalamove eventId is required.");
    }

    if (
      typeof payload.eventType !== "string" ||
      !payload.eventType.trim() ||
      payload.eventType.length > 100
    ) {
      throw new Error("A valid Lalamove eventType is required.");
    }

    const data = this.asRecord(payload.data);
    const order = this.asRecord(data?.order);

    if (!order) {
      throw new Error(
        "Lalamove webhook order information is missing."
      );
    }

    if (
      typeof order.orderId !== "string" ||
      !order.orderId.trim()
    ) {
      throw new Error(
        "Lalamove webhook orderId is missing."
      );
    }

    if (typeof order.status !== "string") {
      throw new Error(
        "Lalamove webhook order status is missing."
      );
    }

    const statusMapping: Record<string, ShipmentStatus> = {
      ASSIGNING_DRIVER: ShipmentStatus.BOOKED,
      ON_GOING: ShipmentStatus.PICKUP_ASSIGNED,
      PICKED_UP: ShipmentStatus.PICKED_UP,
      COMPLETED: ShipmentStatus.DELIVERED,
      CANCELED: ShipmentStatus.CANCELLED,
      REJECTED: ShipmentStatus.FAILED,
      EXPIRED: ShipmentStatus.FAILED
    };

    const status = statusMapping[order.status];

    if (!status) {
      throw new Error(
        `Unsupported Lalamove order status: ${order.status}`
      );
    }

    const stops = Array.isArray(data?.stops)
      ? data.stops
      : [];

    const firstStop = this.asRecord(stops[0]);
    const lastStop = this.asRecord(
      stops.length > 0 ? stops[stops.length - 1] : null
    );

    const proofOfDelivery = this.asRecord(lastStop?.POD);

    const actualPickupOn = this.validateDate(
      firstStop?.pickedUpAt,
      "pickedUpAt"
    );

    const actualDeliveryOn = this.validateDate(
      proofOfDelivery?.deliveredAt,
      "deliveredAt"
    );

    return {
      eventId: payload.eventId.trim(),
      eventType: payload.eventType.trim(),
      trackingNo: null,
      externalRefNo: order.orderId.trim(),
      status,
      statusDescription:
        `Lalamove event ${payload.eventType}: ${order.status}.`,
      actualPickupOn,
      actualDeliveryOn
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
    rawBody: Buffer,
    requestPath: string
  ): Promise<WebhookResult> {
    const configuration =
      await this.configurationRepository.findByRefNo(
        courierConfigurationRefNo
      );

    if (!configuration || !configuration.isActive) {
      throw new Error("Courier configuration not found.");
    }

    const provider = await this.providerRepository.findByRefNo(
      configuration.courierProviderRefNo
    );

    if (!provider || !provider.isActive) {
      throw new Error("Courier provider is unavailable.");
    }

    const rootPayload = this.parseJson(rawBody);
    if (provider.code === "LALAMOVE") {
      console.log("[LALAMOVE WEBHOOK INPUT]", {
        requestPath,
        rawBodyLength: rawBody.length,
        payloadApiKeyMatches:
          rootPayload.apiKey === "pk_test_37fe524ed4bec2ea7f6c331afbf00265",
        timestamp: rootPayload.timestamp,
        eventId: rootPayload.eventId,
        eventType: rootPayload.eventType,
        data: rootPayload.data
      });
    }

    let payload: CourierWebhookPayload;

    if (provider.code === "LALAMOVE") {
      if (!configuration.credentialReference) {
        throw new Error(
          "Lalamove credential reference is not configured."
        );
      }

      const credentialSecret = await this.secretResolver.resolve(
        configuration.credentialReference
      );

      const credentials = this.parseLalamoveCredentials(
        credentialSecret
      );

      if (
        !this.verifyLalamoveSignature(
          rootPayload,
          requestPath,
          credentials
        )
      ) {
        throw new Error(
          "Invalid courier webhook signature."
        );
      }

      payload = this.parseLalamovePayload(rootPayload);
    } else {
      if (!signature) {
        throw new Error(
          "Courier webhook signature is required."
        );
      }

      if (!configuration.webhookSecretReference) {
        throw new Error(
          "Webhook secret is not configured."
        );
      }

      const secret = await this.secretResolver.resolve(
        configuration.webhookSecretReference
      );

      if (
        !this.verifyGenericSignature(
          rawBody,
          signature,
          secret
        )
      ) {
        throw new Error(
          "Invalid courier webhook signature."
        );
      }

      payload = this.parseGenericPayload(rootPayload);
    }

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
        ? await repositories.shipments.findByTrackingNo(
          payload.trackingNo
        )
        : await repositories.shipments.findByExternalRefNo(
          payload.externalRefNo!
        );

      if (!matchedShipment || !matchedShipment.isActive) {
        await repositories.events.update({
          ...event,
          processingStatus: "FAILED",
          errorMessage:
            "No active shipment matched the supplied reference.",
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
          errorMessage:
            "Shipment became unavailable during processing.",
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
        quotation.courierConfigurationRefNo !==
        courierConfigurationRefNo
      ) {
        await repositories.events.update({
          ...event,
          shipmentRefNo: shipment.refNo,
          processingStatus: "FAILED",
          errorMessage:
            "Shipment does not belong to this courier configuration.",
          processedOn: new Date()
        });

        return {
          duplicate: false,
          processed: false,
          message:
            "Shipment does not belong to this courier configuration.",
          shipmentRefNo: shipment.refNo
        };
      }

      const now = new Date();

      const canUpdateStatus = this.canApplyStatus(
        shipment.currentStatus,
        payload.status
      );

      const nextStatus = canUpdateStatus
        ? payload.status
        : shipment.currentStatus;

      const statusChanged =
        shipment.currentStatus !== nextStatus;

      // Preserve timestamps already received.
      // This prevents delayed webhook events from overwriting them.
      const nextActualPickupOn =
        shipment.actualPickupOn ??
        (payload.actualPickupOn
          ? new Date(payload.actualPickupOn)
          : null);

      const nextActualDeliveryOn =
        shipment.actualDeliveryOn ??
        (payload.actualDeliveryOn
          ? new Date(payload.actualDeliveryOn)
          : null);

      const timestampsChanged =
        nextActualPickupOn !== shipment.actualPickupOn ||
        nextActualDeliveryOn !== shipment.actualDeliveryOn;

      if (!canUpdateStatus && !timestampsChanged) {
        await repositories.events.update({
          ...event,
          shipmentRefNo: shipment.refNo,
          processingStatus: "PROCESSED",
          errorMessage:
            "Ignored an outdated or terminal shipment status update.",
          processedOn: now
        });

        return {
          duplicate: false,
          processed: true,
          message:
            "Webhook accepted; outdated status update ignored.",
          shipmentRefNo: shipment.refNo
        };
      }

      const updatedShipment = await repositories.shipments.update({
        ...shipment,
        currentStatus: nextStatus,
        actualPickupOn: nextActualPickupOn,
        actualDeliveryOn: nextActualDeliveryOn,
        cancelledOn:
          nextStatus === ShipmentStatus.CANCELLED
            ? shipment.cancelledOn ?? now
            : shipment.cancelledOn,
        rawResponse: payload,
        updatedOn: now
      });

      if (statusChanged) {
        await repositories.shipmentStatusHistory.create({
          refNo: await this.referenceNumberGenerator.generate("HH"),
          shipmentRefNo: shipment.refNo,
          status: nextStatus,
          remarks:
            payload.statusDescription ??
            `Courier webhook reported shipment status ${nextStatus}.`,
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

      let message: string;

      if (statusChanged && timestampsChanged) {
        message =
          "Courier webhook processed; shipment status and timestamps updated.";
      } else if (statusChanged) {
        message =
          "Courier webhook processed successfully.";
      } else if (timestampsChanged) {
        message =
          "Courier webhook processed; shipment timestamps updated.";
      } else {
        message =
          "Courier webhook received; shipment status was unchanged.";
      }

      return {
        duplicate: false,
        processed: true,
        message,
        shipmentRefNo: updatedShipment?.refNo ?? shipment.refNo
      };
    });
  }
}
