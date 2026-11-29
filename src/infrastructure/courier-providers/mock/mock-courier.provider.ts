
import { CourierProvider } from "../../../domain/interfaces/courier-provider.interface.js";
import { ShippingQuotationRequest } from "../../../domain/models/shipping-quotation-request.model.js";
import { ShippingQuotationResult } from "../../../domain/models/shipping-quotation-result.model.js";
import { ServiceCategory } from "../../../domain/enums/service-category.enum.js";
import { CourierConfiguration } from "../../../domain/entities/courier-configuration.entity.js";
import { ShippingShipmentRequest } from "../../../domain/models/shipping-shipment-request.model.js";
import { ShippingShipmentResult } from "../../../domain/models/shipping-shipment-result.model.js";
import { ShippingTrackingRequest } from "../../../domain/models/shipping-tracking-request.model.js";
import { ShippingTrackingResult } from "../../../domain/models/shipping-tracking-result.model.js";
import { ShipmentStatus } from "../../../domain/enums/shipment-status.enum.js";
import { ShippingCancellationRequest } from "../../../domain/models/shipping-cancellation-request.model.js";
import { ShippingCancellationResult } from "../../../domain/models/shipping-cancellation-result.model.js";

export class MockCourierProvider implements CourierProvider {
    readonly providerCode = "MOCK_COURIER";

    async getQuotation(
        request: ShippingQuotationRequest,
        _configuration: CourierConfiguration
    ): Promise<ShippingQuotationResult> {
        const totalWeight = request.items.reduce(
            (total, item) => total + (item.weight ?? 0) * item.quantity,
            0
        );

        const baseAmount = 80 + totalWeight * 10;

        return {
            services: [
                {
                    serviceCode: ServiceCategory.STANDARD,
                    serviceName: "Mock Standard Delivery",
                    externalServiceCode: "MOCK-STANDARD",
                    externalRefNo: `MOCK-${request.deliveryRequestRefNo}-STD`,
                    quotedAmount: baseAmount,
                    currencyCode: "PHP",
                    estimatedPickupOn: null,
                    estimatedDeliveryOn: null,
                    validUntil: new Date(Date.now() + 30 * 60 * 1000)
                },
                {
                    serviceCode: ServiceCategory.EXPRESS,
                    serviceName: "Mock Express Delivery",
                    externalServiceCode: "MOCK-EXPRESS",
                    externalRefNo: `MOCK-${request.deliveryRequestRefNo}-EXP`,
                    quotedAmount: baseAmount * 1.5,
                    currencyCode: "PHP",
                    estimatedPickupOn: null,
                    estimatedDeliveryOn: null,
                    validUntil: new Date(Date.now() + 30 * 60 * 1000)
                },
                {
                    serviceCode: ServiceCategory.SAME_DAY,
                    serviceName: "Mock Same Day Delivery",
                    externalServiceCode: "MOCK-SAME-DAY",
                    externalRefNo: `MOCK-${request.deliveryRequestRefNo}-SD`,
                    quotedAmount: baseAmount * 2,
                    currencyCode: "PHP",
                    estimatedPickupOn: null,
                    estimatedDeliveryOn: null,
                    validUntil: new Date(Date.now() + 30 * 60 * 1000)
                }
            ],
            rawResponse: {
                provider: this.providerCode,
                requestReference: request.deliveryRequestRefNo,
                calculatedWeight: totalWeight,
                baseAmount,
                servicesReturned: 3
            }
        };
    }


    async createShipment(
        request: ShippingShipmentRequest,
        configuration: CourierConfiguration
    ): Promise<ShippingShipmentResult> {
        const now = new Date();

        return {
            externalRefNo: `MOCK-${Date.now()}`,
            trackingNo: `MOCK-TRK-${Date.now()}`,
            bookedAmount: 105,
            currencyCode: "PHP",
            bookedOn: now,
            estimatedPickupOn: new Date(now.getTime() + 60 * 60 * 1000),
            estimatedDeliveryOn: new Date(now.getTime() + 24 * 60 * 60 * 1000),
            rawResponse: {
                provider: this.providerCode,
                account: configuration.accountName,
                deliveryRequestRefNo: request.deliveryRequestRefNo,
                deliveryQuotationRefNo: request.deliveryQuotationRefNo,
                status: "BOOKED",
                message: "Mock shipment successfully booked."
            }
        };
    }


    async trackShipment(
        request: ShippingTrackingRequest,
        _configuration: CourierConfiguration
    ): Promise<ShippingTrackingResult> {
        const trackedOn = new Date();

        return {
            currentStatus: ShipmentStatus.IN_TRANSIT,
            statusDescription: "Shipment is currently in transit.",
            actualPickupOn: new Date(
                trackedOn.getTime() - 30 * 60 * 1000
            ),
            actualDeliveryOn: null,
            rawResponse: {
                provider: "MOCK_COURIER",
                status: "IN_TRANSIT",
                message: "Mock shipment tracking retrieved successfully.",
                deliveryRequestRefNo: request.deliveryRequestRefNo,
                externalRefNo: request.externalRefNo,
                trackingNo: request.trackingNo,
                trackedOn
            }
        };
    }

    async cancelShipment(
        request: ShippingCancellationRequest,
        _configuration: CourierConfiguration
    ): Promise<ShippingCancellationResult> {
        const cancelledOn = new Date();

        return {
            cancelled: true,
            rawResponse: {
                provider: "MOCK_COURIER",
                status: "CANCELLED",
                message: "Mock shipment successfully cancelled.",
                deliveryRequestRefNo: request.deliveryRequestRefNo,
                externalRefNo: request.externalRefNo,
                trackingNo: request.trackingNo,
                cancellationReason: request.cancellationReason,
                cancelledOn
            }
        };
    }
}
