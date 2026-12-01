import { DeliveryStopRepository } from "../../domain/interfaces/delivery-stop-repository.interface.js";
import { DeliveryItemRepository } from "../../domain/interfaces/delivery-item-repository.interface.js";
import { CourierConfigurationRepository } from "../../domain/interfaces/courier-configuration-repository.interface.js";
import { CourierProviderRepository } from "../../domain/interfaces/courier-provider-repository.interface.js";
import { CourierProviderRegistry } from "../interfaces/courier-provider-registry.interface.js";
import { ShipmentBookingUnitOfWork } from "../../domain/interfaces/shipment-booking-unit-of-work.interface.js";
import { ReferenceNumberGenerator } from "../../domain/interfaces/reference-number-generator.interface.js";

import { Shipment } from "../../domain/entities/shipment.entity.js";
import { CourierOperation } from "../../domain/entities/courier-operation.entity.js";

import { DeliveryRequestStatus } from "../../domain/enums/delivery-request-status.enum.js";
import { QuotationStatus } from "../../domain/enums/quotation-status.enum.js";
import { ShipmentStatus } from "../../domain/enums/shipment-status.enum.js";
import { ShipmentStatusChangeActorType } from "../../domain/enums/shipment-status-change-actor-type.enum.js";
import { CourierOperationType } from "../../domain/enums/courier-operation-type.enum.js";
import { CourierOperationStatus } from "../../domain/enums/courier-operation-status.enum.js";

import { ShippingShipmentResult } from "../../domain/models/shipping-shipment-result.model.js";
import { ShippingShipmentRequestMapper } from "../mappers/shipping-shipment-request.mapper.js";

import { CourierConfiguration } from "../../domain/entities/courier-configuration.entity.js";
import { CourierProvider } from "../../domain/interfaces/courier-provider.interface.js";
import { ShippingShipmentRequest } from "../../domain/models/shipping-shipment-request.model.js";
import { DeliveryQuotationAttemptRepository } from "../../domain/interfaces/delivery-quotation-attempt-repository.interface.js";
import { QuotationAttemptStatus } from "../../domain/enums/quotation-attempt-status.enum.js";

export class CreateShipmentUseCase {
    constructor(
        private readonly deliveryStopRepository: DeliveryStopRepository,
        private readonly deliveryItemRepository: DeliveryItemRepository,
        private readonly quotationAttemptRepository: DeliveryQuotationAttemptRepository,
        private readonly courierConfigurationRepository: CourierConfigurationRepository,
        private readonly courierProviderRepository: CourierProviderRepository,
        private readonly providerRegistry: CourierProviderRegistry,
        private readonly shipmentBookingUnitOfWork: ShipmentBookingUnitOfWork,
        private readonly referenceNumberGenerator: ReferenceNumberGenerator,
        private readonly shipmentRequestMapper: ShippingShipmentRequestMapper,
    ) { }

    async execute(
        deliveryRequestRefNo: string,
        deliveryQuotationRefNo: string,
        authenticatedMerchantRefNo: string
    ): Promise<Shipment> {
        const bookingData = await this.shipmentBookingUnitOfWork.execute(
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

                if (deliveryRequest.currentStatus !== DeliveryRequestStatus.CONFIRMED) {
                    throw new Error("Only confirmed delivery requests can be booked.");
                }

                const existingShipment =
                    await repositories.shipments.findByDeliveryRequestRefNo(
                        deliveryRequestRefNo
                    );

                if (existingShipment) {
                    const existingOperation =
                        await repositories.courierOperations.findByShipmentAndType(
                            existingShipment.refNo,
                            CourierOperationType.BOOK
                        );

                    if (
                        existingOperation?.processingStatus ===
                        CourierOperationStatus.SUCCEEDED
                    ) {
                        return {
                            alreadyProcessed: true,
                            deliveryRequest,
                            quotation: null,
                            shipment: existingShipment,
                            operation: existingOperation
                        };
                    }

                    if (
                        existingOperation?.processingStatus ===
                        CourierOperationStatus.PROCESSING ||
                        existingOperation?.processingStatus ===
                        CourierOperationStatus.PENDING ||
                        existingOperation?.processingStatus ===
                        CourierOperationStatus.RECONCILIATION_REQUIRED
                    ) {
                        throw new Error(
                            "Shipment booking is already in progress or requires reconciliation."
                        );
                    }

                    throw new Error(
                        "A shipment booking already exists. Review its courier operation before attempting another booking."
                    );
                }

                const quotation = await repositories.quotations.findByRefNo(
                    deliveryQuotationRefNo
                );

                if (
                    !quotation ||
                    !quotation.isActive ||
                    quotation.deliveryRequestRefNo !== deliveryRequestRefNo ||
                    quotation.currentStatus !== QuotationStatus.SELECTED
                ) {
                    throw new Error("The selected delivery quotation was not found.");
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

                const savedShipment = await repositories.shipments.create(shipment);

                const operation: CourierOperation = {
                    refNo: await this.referenceNumberGenerator.generate("CO"),
                    shipmentRefNo: savedShipment.refNo,
                    operationType: CourierOperationType.BOOK,
                    idempotencyKey: `BOOK:${deliveryRequestRefNo}`,
                    processingStatus: CourierOperationStatus.PENDING,
                    attemptCount: 0,
                    maxAttempts: 3,
                    nextAttemptOn: null,
                    requestPayload: {
                        deliveryRequestRefNo,
                        deliveryQuotationRefNo
                    },
                    responsePayload: null,
                    errorMessage: null,
                    startedOn: null,
                    completedOn: null,
                    isActive: true,
                    createdOn: now,
                    updatedOn: now
                };

                const savedOperation =
                    await repositories.courierOperations.create(operation);

                await repositories.shipmentStatusHistory.create({
                    refNo: await this.referenceNumberGenerator.generate("HH"),
                    shipmentRefNo: savedShipment.refNo,
                    status: ShipmentStatus.PENDING_BOOKING,
                    remarks: "Shipment booking initiated.",
                    changedByType: ShipmentStatusChangeActorType.SYSTEM,
                    changedByRef: null,
                    createdOn: now
                });

                return {
                    alreadyProcessed: false,
                    deliveryRequest,
                    quotation,
                    shipment: savedShipment,
                    operation: savedOperation
                };
            }
        );

        if (bookingData.alreadyProcessed || !bookingData.quotation) {
            return bookingData.shipment;
        }

        const { shipment, operation, quotation, deliveryRequest } = bookingData;

        let configuration: CourierConfiguration;
        let adapter: CourierProvider;
        let shippingRequest: ShippingShipmentRequest;

        // Local preparation failures are definitive: no courier request was sent.
        try {
            const foundConfiguration =
                await this.courierConfigurationRepository.findByRefNo(
                    quotation.courierConfigurationRefNo
                );

            if (!foundConfiguration || !foundConfiguration.isActive) {
                throw new Error("Courier configuration is unavailable.");
            }

            configuration = foundConfiguration;

            const provider = await this.courierProviderRepository.findByRefNo(
                configuration.courierProviderRefNo
            );

            if (!provider || !provider.isActive) {
                throw new Error("Courier provider is unavailable.");
            }

            const registeredAdapter = this.providerRegistry.getProvider(provider.code);

            if (!registeredAdapter) {
                throw new Error(`Courier adapter ${provider.code} is not registered.`);
            }

            adapter = registeredAdapter;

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
                throw new Error("Delivery request must have active stops and items.");
            }

            const quotationAttempt =
                await this.quotationAttemptRepository.findByRefNo(
                    quotation.quotationAttemptRefNo
                );

            if (
                !quotationAttempt ||
                !quotationAttempt.isActive ||
                quotationAttempt.currentStatus !== QuotationAttemptStatus.SUCCESS ||
                quotationAttempt.rawResponse === null
            ) {
                throw new Error(
                    "The original courier quotation response is unavailable."
                );
            }

            shippingRequest = this.shipmentRequestMapper.toModel(
                deliveryRequest,
                activeStops,
                activeItems,
                quotation,
                quotationAttempt.rawResponse
            );
        } catch (error) {
            await this.finishBookingFailure(
                shipment,
                operation,
                error instanceof Error
                    ? error.message
                    : "Shipment preparation failed."
            );

            throw error;
        }

        // Persist PROCESSING before making the external call.
        await this.shipmentBookingUnitOfWork.execute(
            async ({ courierOperations }) => {
                const current = await courierOperations.findByRefNo(operation.refNo);

                if (!current || current.processingStatus !== CourierOperationStatus.PENDING) {
                    throw new Error("Courier booking operation is no longer pending.");
                }

                await courierOperations.update({
                    ...current,
                    processingStatus: CourierOperationStatus.PROCESSING,
                    attemptCount: current.attemptCount + 1,
                    startedOn: new Date(),
                    updatedOn: new Date()
                });
            }
        );

        let courierResult: ShippingShipmentResult;

        try {
            courierResult = await adapter.createShipment(
                shippingRequest,
                configuration
            );
        } catch (error) {
            await this.markBookingUncertain(
                operation.refNo,
                error instanceof Error ? error.message : "Unknown courier error."
            );

            throw new Error(
                "Courier booking outcome is uncertain. The operation requires reconciliation; it will not be automatically retried."
            );
        }

        if (
            !Number.isFinite(courierResult.bookedAmount) ||
            courierResult.bookedAmount < 0 ||
            !courierResult.currencyCode?.trim()
        ) {
            await this.markBookingUncertain(
                operation.refNo,
                "Courier returned invalid shipment booking data."
            );

            throw new Error(
                "Courier returned invalid booking data. Reconciliation is required."
            );
        }

        const bookedOn = new Date();

        return this.shipmentBookingUnitOfWork.execute(
            async ({ shipments, shipmentStatusHistory, courierOperations }) => {
                const currentOperation =
                    await courierOperations.findByRefNo(operation.refNo);

                if (
                    !currentOperation ||
                    currentOperation.processingStatus !== CourierOperationStatus.PROCESSING
                ) {
                    throw new Error("Courier booking operation state has changed.");
                }

                const savedShipment = await shipments.update({
                    ...shipment,
                    externalRefNo: courierResult.externalRefNo,
                    trackingNo: courierResult.trackingNo,
                    currentStatus: ShipmentStatus.BOOKED,
                    bookedAmount: courierResult.bookedAmount,
                    currencyCode: courierResult.currencyCode,
                    bookedOn: courierResult.bookedOn ?? bookedOn,
                    estimatedPickupOn: courierResult.estimatedPickupOn,
                    estimatedDeliveryOn: courierResult.estimatedDeliveryOn,
                    rawResponse: courierResult.rawResponse,
                    updatedOn: bookedOn
                });

                if (!savedShipment) {
                    throw new Error("Failed to save booked shipment.");
                }

                await courierOperations.update({
                    ...currentOperation,
                    processingStatus: CourierOperationStatus.SUCCEEDED,
                    responsePayload: courierResult.rawResponse,
                    errorMessage: null,
                    completedOn: bookedOn,
                    updatedOn: bookedOn
                });

                await shipmentStatusHistory.create({
                    refNo: await this.referenceNumberGenerator.generate("HH"),
                    shipmentRefNo: savedShipment.refNo,
                    status: ShipmentStatus.BOOKED,
                    remarks: "Shipment successfully booked with courier provider.",
                    changedByType: ShipmentStatusChangeActorType.COURIER,
                    changedByRef: null,
                    createdOn: bookedOn
                });

                return savedShipment;
            }
        );
    }

    private async finishBookingFailure(
        shipment: Shipment,
        operation: CourierOperation,
        message: string
    ): Promise<void> {
        const failedOn = new Date();

        await this.shipmentBookingUnitOfWork.execute(
            async ({ shipments, shipmentStatusHistory, courierOperations }) => {
                const currentOperation =
                    await courierOperations.findByRefNo(operation.refNo);

                if (!currentOperation) {
                    throw new Error("Courier operation not found.");
                }

                await courierOperations.update({
                    ...currentOperation,
                    processingStatus: CourierOperationStatus.FAILED,
                    errorMessage: message,
                    completedOn: failedOn,
                    updatedOn: failedOn
                });

                const savedShipment = await shipments.update({
                    ...shipment,
                    currentStatus: ShipmentStatus.FAILED,
                    rawResponse: { error: message },
                    updatedOn: failedOn
                });

                if (!savedShipment) {
                    throw new Error("Failed to update shipment booking status.");
                }

                await shipmentStatusHistory.create({
                    refNo: await this.referenceNumberGenerator.generate("HH"),
                    shipmentRefNo: savedShipment.refNo,
                    status: ShipmentStatus.FAILED,
                    remarks: "Shipment booking preparation failed.",
                    changedByType: ShipmentStatusChangeActorType.SYSTEM,
                    changedByRef: null,
                    createdOn: failedOn
                });
            }
        );
    }

    private async markBookingUncertain(
        operationRefNo: string,
        message: string
    ): Promise<void> {
        await this.shipmentBookingUnitOfWork.execute(
            async ({ courierOperations }) => {
                const operation = await courierOperations.findByRefNo(operationRefNo);

                if (!operation) {
                    throw new Error("Courier operation not found.");
                }

                await courierOperations.update({
                    ...operation,
                    processingStatus: CourierOperationStatus.RECONCILIATION_REQUIRED,
                    errorMessage: message,
                    updatedOn: new Date()
                });
            }
        );
    }
}