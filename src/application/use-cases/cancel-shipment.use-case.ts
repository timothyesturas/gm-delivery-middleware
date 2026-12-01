import { ShipmentBookingUnitOfWork } from "../../domain/interfaces/shipment-booking-unit-of-work.interface.js";
import { DeliveryQuotationRepository } from "../../domain/interfaces/delivery-quotation-repository.interface.js";
import { CourierConfigurationRepository } from "../../domain/interfaces/courier-configuration-repository.interface.js";
import { CourierProviderRepository } from "../../domain/interfaces/courier-provider-repository.interface.js";
import { ReferenceNumberGenerator } from "../../domain/interfaces/reference-number-generator.interface.js";
import { CourierProviderRegistry } from "../interfaces/courier-provider-registry.interface.js";

import { Shipment } from "../../domain/entities/shipment.entity.js";
import { CourierOperation } from "../../domain/entities/courier-operation.entity.js";

import { ShipmentStatus } from "../../domain/enums/shipment-status.enum.js";
import { ShipmentStatusChangeActorType } from "../../domain/enums/shipment-status-change-actor-type.enum.js";
import { CourierOperationType } from "../../domain/enums/courier-operation-type.enum.js";
import { CourierOperationStatus } from "../../domain/enums/courier-operation-status.enum.js";

import { ShippingCancellationRequest } from "../../domain/models/shipping-cancellation-request.model.js";
import { CourierConfiguration } from "../../domain/entities/courier-configuration.entity.js";
import {
    CourierProvider as CourierProviderAdapter
} from "../../domain/interfaces/courier-provider.interface.js";
import { ShippingCancellationResult } from "../../domain/models/shipping-cancellation-result.model.js";

export class CancelShipmentUseCase {
    constructor(
        private readonly quotationRepository: DeliveryQuotationRepository,
        private readonly courierConfigurationRepository: CourierConfigurationRepository,
        private readonly courierProviderRepository: CourierProviderRepository,
        private readonly providerRegistry: CourierProviderRegistry,
        private readonly shipmentBookingUnitOfWork: ShipmentBookingUnitOfWork,
        private readonly referenceNumberGenerator: ReferenceNumberGenerator
    ) { }

    async execute(
        shipmentRefNo: string,
        merchantRefNo: string,
        cancellationReason: string | null
    ): Promise<Shipment> {
        const cancellationData =
            await this.shipmentBookingUnitOfWork.execute(
                async ({ shipments, deliveryRequests, courierOperations }) => {
                    const shipment = await shipments.findByRefNoForUpdate(shipmentRefNo);

                    if (!shipment || !shipment.isActive) {
                        throw new Error("Shipment not found.");
                    }

                    const deliveryRequest = await deliveryRequests.findByRefNo(
                        shipment.deliveryRequestRefNo
                    );

                    if (
                        !deliveryRequest ||
                        !deliveryRequest.isActive ||
                        deliveryRequest.merchantRefNo !== merchantRefNo
                    ) {
                        throw new Error("Shipment not found.");
                    }

                    if (shipment.currentStatus === ShipmentStatus.CANCELLED) {
                        return {
                            alreadyCancelled: true,
                            shipment,
                            operation: null
                        };
                    }

                    const existingOperation =
                        await courierOperations.findByShipmentAndType(
                            shipmentRefNo,
                            CourierOperationType.CANCEL
                        );

                    if (existingOperation) {
                        if (
                            existingOperation.processingStatus ===
                            CourierOperationStatus.SUCCEEDED
                        ) {
                            return {
                                alreadyCancelled: true,
                                shipment,
                                operation: existingOperation
                            };
                        }

                        if (
                            existingOperation.processingStatus ===
                            CourierOperationStatus.PROCESSING ||
                            existingOperation.processingStatus ===
                            CourierOperationStatus.PENDING ||
                            existingOperation.processingStatus ===
                            CourierOperationStatus.RECONCILIATION_REQUIRED
                        ) {
                            throw new Error(
                                "Shipment cancellation is already in progress or requires reconciliation."
                            );
                        }

                        throw new Error(
                            "A previous cancellation operation exists and must be reviewed before another attempt."
                        );
                    }

                    const cancellableStatuses = [
                        ShipmentStatus.BOOKED,
                        ShipmentStatus.PICKUP_ASSIGNED,
                        ShipmentStatus.PICKED_UP,
                        ShipmentStatus.IN_TRANSIT,
                        ShipmentStatus.OUT_FOR_DELIVERY
                    ];

                    if (!cancellableStatuses.includes(shipment.currentStatus)) {
                        throw new Error(
                            `Shipment cannot be cancelled while its status is ${shipment.currentStatus}.`
                        );
                    }

                    const now = new Date();

                    const operation: CourierOperation = {
                        refNo: await this.referenceNumberGenerator.generate("CO"),
                        shipmentRefNo,
                        operationType: CourierOperationType.CANCEL,
                        idempotencyKey: `CANCEL:${shipmentRefNo}`,
                        processingStatus: CourierOperationStatus.PENDING,
                        attemptCount: 0,
                        maxAttempts: 3,
                        nextAttemptOn: null,
                        requestPayload: {
                            deliveryRequestRefNo: shipment.deliveryRequestRefNo,
                            externalRefNo: shipment.externalRefNo,
                            trackingNo: shipment.trackingNo,
                            cancellationReason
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
                        await courierOperations.create(operation);

                    return {
                        alreadyCancelled: false,
                        shipment,
                        operation: savedOperation
                    };
                }
            );

        if (cancellationData.alreadyCancelled) {
            return cancellationData.shipment;
        }

        const { shipment, operation } = cancellationData;

        if (!operation) {
            return shipment;
        }

        let configuration: CourierConfiguration;
        let adapter: CourierProviderAdapter;

        const request: ShippingCancellationRequest = {
            deliveryRequestRefNo: shipment.deliveryRequestRefNo,
            externalRefNo: shipment.externalRefNo,
            trackingNo: shipment.trackingNo,
            cancellationReason
        };

        // Failures before the external call are definitive.
        try {
            const quotation = await this.quotationRepository.findByRefNo(
                shipment.deliveryQuotationRefNo
            );

            if (!quotation) {
                throw new Error("Shipment quotation not found.");
            }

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

        } catch (error) {
            await this.finishCancellationFailure(
                operation,
                error instanceof Error
                    ? error.message
                    : "Cancellation preparation failed."
            );

            throw error;
        }

        await this.shipmentBookingUnitOfWork.execute(
            async ({ courierOperations }) => {
                const current = await courierOperations.findByRefNo(operation.refNo);

                if (!current || current.processingStatus !== CourierOperationStatus.PENDING) {
                    throw new Error("Courier cancellation operation is no longer pending.");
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

        let result: ShippingCancellationResult;

        try {
            result = await adapter.cancelShipment(request, configuration);
        } catch (error) {
            await this.markCancellationUncertain(
                operation.refNo,
                error instanceof Error ? error.message : "Unknown courier error."
            );

            throw new Error(
                "Courier cancellation outcome is uncertain. Reconciliation is required; the request will not be automatically retried."
            );
        }

        if (!result.cancelled) {
            await this.finishCancellationFailure(
                operation,
                "Courier provider rejected the cancellation request."
            );

            throw new Error("Courier provider rejected the cancellation request.");
        }

        const cancelledOn = new Date();

        return this.shipmentBookingUnitOfWork.execute(
            async ({ shipments, shipmentStatusHistory, courierOperations }) => {
                const currentOperation =
                    await courierOperations.findByRefNo(operation.refNo);

                if (
                    !currentOperation ||
                    currentOperation.processingStatus !== CourierOperationStatus.PROCESSING
                ) {
                    throw new Error("Courier cancellation operation state has changed.");
                }

                const currentShipment =
                    await shipments.findByRefNoForUpdate(shipmentRefNo);

                if (!currentShipment || !currentShipment.isActive) {
                    throw new Error("Shipment not found.");
                }

                if (currentShipment.currentStatus === ShipmentStatus.CANCELLED) {
                    await courierOperations.update({
                        ...currentOperation,
                        processingStatus: CourierOperationStatus.SUCCEEDED,
                        responsePayload: result.rawResponse,
                        completedOn: cancelledOn,
                        updatedOn: cancelledOn
                    });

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

                const savedShipment = await shipments.update({
                    ...currentShipment,
                    currentStatus: ShipmentStatus.CANCELLED,
                    cancelledOn,
                    cancellationReason,
                    rawResponse: result.rawResponse,
                    updatedOn: cancelledOn
                });

                if (!savedShipment) {
                    throw new Error("Failed to update cancelled shipment.");
                }

                await courierOperations.update({
                    ...currentOperation,
                    processingStatus: CourierOperationStatus.SUCCEEDED,
                    responsePayload: result.rawResponse,
                    errorMessage: null,
                    completedOn: cancelledOn,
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

    private async finishCancellationFailure(
        operation: CourierOperation,
        message: string
    ): Promise<void> {
        await this.shipmentBookingUnitOfWork.execute(
            async ({ courierOperations }) => {
                const current = await courierOperations.findByRefNo(operation.refNo);

                if (!current) {
                    throw new Error("Courier operation not found.");
                }

                await courierOperations.update({
                    ...current,
                    processingStatus: CourierOperationStatus.FAILED,
                    errorMessage: message,
                    completedOn: new Date(),
                    updatedOn: new Date()
                });
            }
        );
    }

    private async markCancellationUncertain(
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