
import { createHmac, randomUUID } from "node:crypto";

import { CourierProvider } from "../../../domain/interfaces/courier-provider.interface.js";
import { SecretResolver } from "../../../domain/interfaces/secret-resolver.interface.js";
import { CourierConfiguration } from "../../../domain/entities/courier-configuration.entity.js";

import { ShippingQuotationRequest } from "../../../domain/models/shipping-quotation-request.model.js";
import { ShippingQuotationResult } from "../../../domain/models/shipping-quotation-result.model.js";

import { ShippingShipmentRequest } from "../../../domain/models/shipping-shipment-request.model.js";
import { ShippingShipmentResult } from "../../../domain/models/shipping-shipment-result.model.js";

import { ShippingTrackingRequest } from "../../../domain/models/shipping-tracking-request.model.js";
import { ShippingTrackingResult } from "../../../domain/models/shipping-tracking-result.model.js";

import { ShippingCancellationRequest } from "../../../domain/models/shipping-cancellation-request.model.js";
import { ShippingCancellationResult } from "../../../domain/models/shipping-cancellation-result.model.js";

import { ServiceCategory } from "../../../domain/enums/service-category.enum.js";
import { ShipmentStatus } from "../../../domain/enums/shipment-status.enum.js";

interface LalamoveCredentials {
    apiKey: string;
    apiSecret: string;
}

interface LalamoveQuotationResponse {
    data: {
        quotationId: string;
        expiresAt: string;
        serviceType: string;
        priceBreakdown: {
            total: string;
            currency: string;
        };
    };
}

export class LalamoveCourierProvider implements CourierProvider {
    readonly providerCode = "LALAMOVE";

    private readonly quotationPath = "/v3/quotations";
    private readonly market = "PH";
    private readonly serviceType = "MOTORCYCLE";
    private readonly language = "en_PH";

    constructor(
        private readonly secretResolver: SecretResolver
    ) { }

    async getQuotation(
        request: ShippingQuotationRequest,
        configuration: CourierConfiguration
    ): Promise<ShippingQuotationResult> {
        const credentials = await this.getCredentials(configuration);

        const stops = [...request.stops]
            .sort((a, b) => a.stopSequence - b.stopSequence)
            .map((stop) => {
                if (
                    stop.latitude === null ||
                    stop.longitude === null ||
                    !Number.isFinite(stop.latitude) ||
                    !Number.isFinite(stop.longitude) ||
                    stop.latitude < -90 ||
                    stop.latitude > 90 ||
                    stop.longitude < -180 ||
                    stop.longitude > 180
                ) {
                    throw new Error(
                        `Valid coordinates are required for stop ${stop.stopSequence}.`
                    );
                }

                const address = [
                    stop.addressLine,
                    stop.city,
                    stop.province,
                    stop.postalCode,
                    stop.countryCode
                ]
                    .filter(
                        (part): part is string =>
                            typeof part === "string" &&
                            part.trim().length > 0
                    )
                    .join(", ");

                return {
                    coordinates: {
                        lat: String(stop.latitude),
                        lng: String(stop.longitude)
                    },
                    address
                };
            });

        if (stops.length < 2) {
            throw new Error(
                "Lalamove quotation requires at least two delivery stops."
            );
        }

        const body = JSON.stringify({
            data: {
                serviceType: this.serviceType,
                language: this.language,
                stops
            }
        });

        const timestamp = Date.now().toString();
        const requestId = randomUUID();

        // This signature format matches the successful
        // PowerShell sandbox request.
        const rawSignature = [
            timestamp,
            "POST",
            this.quotationPath,
            "",
            body
        ].join("\r\n");

        const signature = createHmac(
            "sha256",
            credentials.apiSecret
        )
            .update(rawSignature, "utf8")
            .digest("hex");

        const authorization =
            `hmac ${credentials.apiKey}:${timestamp}:${signature}`;

        const baseUrl = configuration.baseUrl.replace(/\/+$/, "");
        const url = `${baseUrl}${this.quotationPath}`;

        const controller = new AbortController();

        const timeout = setTimeout(
            () => controller.abort(),
            15000
        );

        let response: Response;

        try {
            response = await fetch(url, {
                method: "POST",
                headers: {
                    Authorization: authorization,
                    Market: this.market,
                    "Request-ID": requestId,
                    "Content-Type": "application/json"
                },
                body,
                signal: controller.signal
            });
        } catch (error) {
            if (
                error instanceof Error &&
                error.name === "AbortError"
            ) {
                throw new Error(
                    "Lalamove quotation request timed out."
                );
            }

            throw new Error(
                "Unable to connect to the Lalamove quotation API."
            );
        } finally {
            clearTimeout(timeout);
        }

        const responseText = await response.text();

        let rawResponse: unknown;

        try {
            rawResponse = JSON.parse(responseText);
        } catch {
            throw new Error(
                `Lalamove returned an invalid JSON response (HTTP ${response.status}).`
            );
        }

        if (!response.ok) {
            const errorData = this.asRecord(rawResponse);
            const message =
                typeof errorData?.message === "string"
                    ? errorData.message
                    : "Lalamove quotation request failed.";

            throw new Error(
                `Lalamove API error (${response.status}): ${message}`
            );
        }

        const quotation = this.parseQuotationResponse(rawResponse);

        const quotedAmount = Number(
            quotation.priceBreakdown.total
        );

        if (
            !Number.isFinite(quotedAmount) ||
            quotedAmount < 0
        ) {
            throw new Error(
                "Lalamove returned an invalid quotation amount."
            );
        }

        const validUntil = new Date(quotation.expiresAt);

        if (Number.isNaN(validUntil.getTime())) {
            throw new Error(
                "Lalamove returned an invalid quotation expiration date."
            );
        }

        return {
            services: [
                {
                    serviceCode: ServiceCategory.STANDARD,
                    serviceName: "Lalamove Motorcycle Delivery",
                    externalServiceCode: quotation.serviceType,
                    externalRefNo: quotation.quotationId,
                    quotedAmount,
                    currencyCode: quotation.priceBreakdown.currency,
                    estimatedPickupOn: null,
                    estimatedDeliveryOn: null,
                    validUntil
                }
            ],
            rawResponse
        };
    }


    async createShipment(
        request: ShippingShipmentRequest,
        configuration: CourierConfiguration
    ): Promise<ShippingShipmentResult> {
        const credentials = await this.getCredentials(configuration);

        const quotationRoot = this.asRecord(
            request.providerQuotationData
        );

        const quotationData = this.asRecord(quotationRoot?.data);
        const quotationStops = quotationData?.stops;

        if (
            typeof quotationData?.quotationId !== "string" ||
            !Array.isArray(quotationStops) ||
            quotationStops.length !== request.stops.length
        ) {
            throw new Error(
                "Original Lalamove quotation data is missing or invalid."
            );
        }

        const stopIds = quotationStops.map((value) => {
            const stop = this.asRecord(value);

            if (
                !stop ||
                typeof stop.stopId !== "string" ||
                !stop.stopId.trim()
            ) {
                throw new Error(
                    "Lalamove quotation contains an invalid stop ID."
                );
            }

            return stop.stopId;
        });

        const stops = [...request.stops].sort(
            (a, b) => a.stopSequence - b.stopSequence
        );

        if (stops.length < 2) {
            throw new Error(
                "Lalamove booking requires at least two delivery stops."
            );
        }

        const sender = stops[0];

        if (
            !sender.contactName?.trim() ||
            !sender.contactPhone?.trim()
        ) {
            throw new Error(
                "Pickup contact name and phone are required for Lalamove booking."
            );
        }

        const recipients = stops.slice(1).map((stop, index) => {
            if (
                !stop.contactName?.trim() ||
                !stop.contactPhone?.trim()
            ) {
                throw new Error(
                    `Contact name and phone are required for drop-off stop ${stop.stopSequence}.`
                );
            }

            return {
                stopId: stopIds[index + 1],
                name: stop.contactName,
                phone: stop.contactPhone,
                ...(stop.specialInstructions?.trim()
                    ? { remarks: stop.specialInstructions.trim() }
                    : {})
            };
        });


        console.log(
            "[LALAMOVE BOOKING PHONE CHECK]",
            JSON.stringify({
                sender: {
                    stopId: stopIds[0],
                    phone: sender.contactPhone
                },
                recipients: recipients.map((recipient) => ({
                    stopId: recipient.stopId,
                    phone: recipient.phone
                }))
            })
        );
        const body = JSON.stringify({
            data: {
                quotationId: quotationData.quotationId,
                sender: {
                    stopId: stopIds[0],
                    name: sender.contactName,
                    phone: sender.contactPhone
                },
                recipients,
                isPODEnabled: true
            }
        });

        const path = "/v3/orders";
        const timestamp = Date.now().toString();
        const requestId = randomUUID();

        const rawSignature = [
            timestamp,
            "POST",
            path,
            "",
            body
        ].join("\r\n");

        const signature = createHmac(
            "sha256",
            credentials.apiSecret
        )
            .update(rawSignature, "utf8")
            .digest("hex");

        const authorization =
            `hmac ${credentials.apiKey}:${timestamp}:${signature}`;

        const baseUrl = configuration.baseUrl.replace(/\/+$/, "");
        const controller = new AbortController();

        const timeout = setTimeout(
            () => controller.abort(),
            15000
        );

        let response: Response;

        try {
            response = await fetch(`${baseUrl}${path}`, {
                method: "POST",
                headers: {
                    Authorization: authorization,
                    Market: this.market,
                    "Request-ID": requestId,
                    "Content-Type": "application/json"
                },
                body,
                signal: controller.signal
            });
        } catch (error) {
            if (
                error instanceof Error &&
                error.name === "AbortError"
            ) {
                throw new Error(
                    "Lalamove booking request timed out."
                );
            }

            throw new Error(
                "Unable to connect to the Lalamove booking API."
            );
        } finally {
            clearTimeout(timeout);
        }

        const responseText = await response.text();

        let rawResponse: unknown;

        try {
            rawResponse = JSON.parse(responseText);
        } catch {
            throw new Error(
                `Lalamove returned invalid booking JSON (HTTP ${response.status}).`
            );
        }

        // if (!response.ok) {
        //     const errorData = this.asRecord(rawResponse);

        //     const message =
        //         typeof errorData?.message === "string"
        //             ? errorData.message
        //             : "Lalamove shipment booking failed.";

        //     throw new Error(
        //         `Lalamove API error (${response.status}): ${message}`
        //     );
        // }

        if (!response.ok) {
            const errorData = this.asRecord(rawResponse);

            const message =
                typeof errorData?.message === "string"
                    ? errorData.message
                    : "Lalamove shipment booking failed.";

            const details = JSON.stringify(rawResponse);

            throw new Error(
                `Lalamove API error (${response.status}): ${message}. Details: ${details}`
            );
        }


        const responseRoot = this.asRecord(rawResponse);
        const responseData = this.asRecord(responseRoot?.data);
        const priceBreakdown = this.asRecord(
            responseData?.priceBreakdown
        );

        if (
            typeof responseData?.orderId !== "string" ||
            !responseData.orderId.trim() ||
            typeof priceBreakdown?.total !== "string" ||
            typeof priceBreakdown.currency !== "string"
        ) {
            throw new Error(
                "Lalamove returned an unexpected booking response."
            );
        }

        const bookedAmount = Number(priceBreakdown.total);

        if (
            !Number.isFinite(bookedAmount) ||
            bookedAmount < 0
        ) {
            throw new Error(
                "Lalamove returned an invalid booking amount."
            );
        }

        return {
            externalRefNo: responseData.orderId,
            trackingNo: null,
            bookedAmount,
            currencyCode: priceBreakdown.currency,
            bookedOn: new Date(),
            estimatedPickupOn: null,
            estimatedDeliveryOn: null,
            rawResponse
        };
    }



    async trackShipment(
        request: ShippingTrackingRequest,
        configuration: CourierConfiguration
    ): Promise<ShippingTrackingResult> {
        const credentials = await this.getCredentials(configuration);

        if (!request.externalRefNo?.trim()) {
            throw new Error(
                "Lalamove order reference number is required for tracking."
            );
        }

        const path = `/v3/orders/${encodeURIComponent(
            request.externalRefNo
        )}`;

        const timestamp = Date.now().toString();
        const requestId = randomUUID();

        // GET requests have an empty request body.
        const rawSignature = [
            timestamp,
            "GET",
            path,
            "",
            ""
        ].join("\r\n");

        const signature = createHmac(
            "sha256",
            credentials.apiSecret
        )
            .update(rawSignature, "utf8")
            .digest("hex");

        const authorization =
            `hmac ${credentials.apiKey}:${timestamp}:${signature}`;

        const baseUrl = configuration.baseUrl.replace(/\/+$/, "");

        const controller = new AbortController();

        const timeout = setTimeout(
            () => controller.abort(),
            15000
        );

        let response: Response;

        try {
            response = await fetch(`${baseUrl}${path}`, {
                method: "GET",
                headers: {
                    Authorization: authorization,
                    Market: this.market,
                    "Request-ID": requestId,
                    Accept: "application/json"
                },
                signal: controller.signal
            });
        } catch (error) {
            if (
                error instanceof Error &&
                error.name === "AbortError"
            ) {
                throw new Error(
                    "Lalamove tracking request timed out."
                );
            }

            throw new Error(
                "Unable to connect to the Lalamove tracking API."
            );
        } finally {
            clearTimeout(timeout);
        }

        const responseText = await response.text();

        let rawResponse: unknown;

        try {
            rawResponse = JSON.parse(responseText);
        } catch {
            throw new Error(
                `Lalamove returned invalid tracking JSON (HTTP ${response.status}).`
            );
        }

        if (!response.ok) {
            const errorData = this.asRecord(rawResponse);

            const message =
                typeof errorData?.message === "string"
                    ? errorData.message
                    : "Lalamove tracking request failed.";

            throw new Error(
                `Lalamove tracking API error (${response.status}): ${message}`
            );
        }

        const responseRoot = this.asRecord(rawResponse);
        const responseData = this.asRecord(responseRoot?.data);

        if (
            typeof responseData?.status !== "string"
        ) {
            throw new Error(
                "Lalamove returned an unexpected tracking response."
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

        const currentStatus = statusMapping[responseData.status];

        if (!currentStatus) {
            throw new Error(
                `Unsupported Lalamove tracking status: ${responseData.status}`
            );
        }

        const statusDescriptions: Record<string, string> = {
            ASSIGNING_DRIVER: "Lalamove is assigning a driver.",
            ON_GOING: "A driver has accepted the delivery.",
            PICKED_UP: "The driver has picked up the shipment.",
            COMPLETED: "The shipment has been delivered.",
            CANCELED: "The Lalamove order was cancelled.",
            REJECTED: "The Lalamove order was rejected.",
            EXPIRED: "The Lalamove order expired."
        };

        return {
            currentStatus,
            statusDescription:
                statusDescriptions[responseData.status],
            actualPickupOn: null,
            actualDeliveryOn: null,
            rawResponse
        };
    }


    async cancelShipment(
        _request: ShippingCancellationRequest,
        _configuration: CourierConfiguration
    ): Promise<ShippingCancellationResult> {
        throw new Error(
            "Lalamove shipment cancellation is not implemented yet."
        );
    }

    private async getCredentials(
        configuration: CourierConfiguration
    ): Promise<LalamoveCredentials> {
        if (!configuration.credentialReference) {
            throw new Error(
                "Lalamove credential reference is not configured."
            );
        }

        const secret = await this.secretResolver.resolve(
            configuration.credentialReference
        );

        let parsed: unknown;

        try {
            parsed = JSON.parse(secret);
        } catch {
            throw new Error(
                "Lalamove credentials must be configured as valid JSON."
            );
        }

        const credentials = this.asRecord(parsed);

        if (
            !credentials ||
            typeof credentials.apiKey !== "string" ||
            typeof credentials.apiSecret !== "string" ||
            !credentials.apiKey ||
            !credentials.apiSecret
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

    private parseQuotationResponse(
        value: unknown
    ): LalamoveQuotationResponse["data"] {
        const root = this.asRecord(value);
        const data = this.asRecord(root?.data);
        const priceBreakdown = this.asRecord(
            data?.priceBreakdown
        );

        if (
            typeof data?.quotationId !== "string" ||
            typeof data.expiresAt !== "string" ||
            typeof data.serviceType !== "string" ||
            typeof priceBreakdown?.total !== "string" ||
            typeof priceBreakdown.currency !== "string"
        ) {
            throw new Error(
                "Lalamove returned an unexpected quotation response."
            );
        }

        return {
            quotationId: data.quotationId,
            expiresAt: data.expiresAt,
            serviceType: data.serviceType,
            priceBreakdown: {
                total: priceBreakdown.total,
                currency: priceBreakdown.currency
            }
        };
    }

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
}
