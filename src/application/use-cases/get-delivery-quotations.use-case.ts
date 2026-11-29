
import { DeliveryRequestRepository } from "../../domain/interfaces/delivery-request-repository.interface.js";
import { DeliveryStopRepository } from "../../domain/interfaces/delivery-stop-repository.interface.js";
import { DeliveryItemRepository } from "../../domain/interfaces/delivery-item-repository.interface.js";
import { CourierConfigurationRepository } from "../../domain/interfaces/courier-configuration-repository.interface.js";
import { CourierProviderRepository } from "../../domain/interfaces/courier-provider-repository.interface.js";
import { DeliveryQuotationAttemptRepository } from "../../domain/interfaces/delivery-quotation-attempt-repository.interface.js";
import { CourierProviderRegistry } from "../interfaces/courier-provider-registry.interface.js";
import { QuotationResultUnitOfWork } from "../../domain/interfaces/quotation-result-unit-of-work.interface.js";
import { ReferenceNumberGenerator } from "../../domain/interfaces/reference-number-generator.interface.js";

import { DeliveryQuotationAttempt } from "../../domain/entities/delivery-quotation-attempt.entity.js";
import { DeliveryQuotation } from "../../domain/entities/delivery-quotation.entity.js";
import { CourierConfiguration } from "../../domain/entities/courier-configuration.entity.js";

import { QuotationAttemptStatus } from "../../domain/enums/quotation-attempt-status.enum.js";
import { QuotationStatus } from "../../domain/enums/quotation-status.enum.js";

import { ShippingQuotationResult } from "../../domain/models/shipping-quotation-result.model.js";
import { mapToShippingQuotationRequest } from "../mappers/shipping-quotation-request.mapper.js";
import { DeliveryQuotationStatusHistory } from "../../domain/entities/delivery-quotation-status-history.entity.js";
import { DeliveryRequestStatusHistory } from "../../domain/entities/delivery-request-status-history.entity.js";

import { DeliveryRequestStatus } from "../../domain/enums/delivery-request-status.enum.js";
import { StatusChangeActorType } from "../../domain/enums/status-change-actor-type.enum.js";
import { QuotationStatusChangeActorType } from "../../domain/enums/quotation-status-change-actor-type.enum.js";


interface EligibleCourier {
  configuration: CourierConfiguration;
  providerCode: string;
}

export class GetDeliveryQuotationsUseCase {
  constructor(
    private readonly deliveryRequestRepository: DeliveryRequestRepository,
    private readonly deliveryStopRepository: DeliveryStopRepository,
    private readonly deliveryItemRepository: DeliveryItemRepository,
    private readonly courierConfigurationRepository: CourierConfigurationRepository,
    private readonly courierProviderRepository: CourierProviderRepository,
    private readonly quotationAttemptRepository: DeliveryQuotationAttemptRepository,
    private readonly providerRegistry: CourierProviderRegistry,
    private readonly quotationResultUnitOfWork: QuotationResultUnitOfWork,
    private readonly referenceNumberGenerator: ReferenceNumberGenerator
  ) { }

  async execute(
    deliveryRequestRefNo: string,
    authenticatedMerchantRefNo: string
  ): Promise<DeliveryQuotation[]> {
    // 1. Load and authorize the delivery request.
    const deliveryRequest =
      await this.deliveryRequestRepository.findByRefNo(
        deliveryRequestRefNo
      );

    if (
      !deliveryRequest ||
      !deliveryRequest.isActive ||
      deliveryRequest.merchantRefNo !== authenticatedMerchantRefNo
    ) {
      throw new Error("Delivery request not found.");
    }

    // 2. Load the request's contents and active courier records.
    const [stops, items, configurations, providers] =
      await Promise.all([
        this.deliveryStopRepository.findAllByDeliveryRequestRefNo(
          deliveryRequestRefNo
        ),
        this.deliveryItemRepository.findAllByDeliveryRequestRefNo(
          deliveryRequestRefNo
        ),
        this.courierConfigurationRepository.findAllActive(),
        this.courierProviderRepository.findAllActive()
      ]);

    const activeStops = stops.filter((stop) => stop.isActive);
    const activeItems = items.filter((item) => item.isActive);

    if (activeStops.length === 0 || activeItems.length === 0) {
      throw new Error(
        "Delivery request must have active stops and items."
      );
    }

    const shippingRequest = mapToShippingQuotationRequest(
      deliveryRequest,
      activeStops,
      activeItems
    );

    // 3. Match active configurations with active providers and adapters.
    const activeProviders = new Map(
      providers.map((provider) => [provider.refNo, provider])
    );

    const eligibleCouriers: EligibleCourier[] = [];

    for (const configuration of configurations) {
      const provider = activeProviders.get(
        configuration.courierProviderRefNo
      );

      if (!provider) {
        continue;
      }

      const adapter = this.providerRegistry.getProvider(provider.code);

      if (!adapter) {
        continue;
      }

      eligibleCouriers.push({
        configuration,
        providerCode: provider.code
      });
    }

    if (eligibleCouriers.length === 0) {
      return [];
    }

    // 4. Create pending attempts before contacting courier APIs.
    const attempts = await Promise.all(
      eligibleCouriers.map(async (courier) => {
        const now = new Date();

        const attempt: DeliveryQuotationAttempt = {
          refNo: await this.referenceNumberGenerator.generate("QA"),
          deliveryRequestRefNo,
          courierConfigurationRefNo: courier.configuration.refNo,
          currentStatus: QuotationAttemptStatus.PENDING,
          requestedOn: now,
          completedOn: null,
          durationMs: null,
          errorCode: null,
          errorMessage: null,
          rawResponse: null,
          isActive: true,
          createdOn: now,
          updatedOn: now
        };

        const savedAttempt =
          await this.quotationAttemptRepository.create(attempt);

        return {
          attempt: savedAttempt,
          configuration: courier.configuration,
          providerCode: courier.providerCode
        };
      })
    );

    // 5. Request quotations from all eligible couriers concurrently.
    const results = await Promise.all(
      attempts.map(async ({ attempt, configuration, providerCode }) => {
        const adapter = this.providerRegistry.getProvider(providerCode);

        if (!adapter) {
          throw new Error(
            `Courier adapter ${providerCode} is no longer registered.`
          );
        }

        const startedAt = Date.now();

        let courierResult: ShippingQuotationResult;

        // Only courier execution and response validation belong here.
        try {
          courierResult = await adapter.getQuotation(
            shippingRequest,
            configuration
          );

          if (!Array.isArray(courierResult.services)) {
            throw new Error("Courier returned an invalid services collection.");
          }

          for (const service of courierResult.services) {
            if (
              !service.serviceName?.trim() ||
              !Number.isFinite(service.quotedAmount) ||
              service.quotedAmount < 0 ||
              !service.currencyCode?.trim()
            ) {
              throw new Error("Courier returned invalid quotation data.");
            }
          }
        } catch (error) {
          const completedOn = new Date();

          const failedAttempt: DeliveryQuotationAttempt = {
            ...attempt,
            currentStatus: QuotationAttemptStatus.FAILED,
            completedOn,
            durationMs: Date.now() - startedAt,
            errorCode: "COURIER_QUOTATION_FAILED",
            errorMessage:
              error instanceof Error
                ? error.message
                : "Unknown courier quotation error.",
            updatedOn: completedOn
          };

          // If recording the failure fails, propagate that database error.
          await this.quotationAttemptRepository.update(failedAttempt);

          return [];
        }

        // 6. Prepare the successful attempt and quotation records.
        const completedOn = new Date();
        const durationMs = Date.now() - startedAt;

        const updatedAttempt: DeliveryQuotationAttempt = {
          ...attempt,
          currentStatus:
            courierResult.services.length > 0
              ? QuotationAttemptStatus.SUCCESS
              : QuotationAttemptStatus.NO_SERVICES,
          completedOn,
          durationMs,
          rawResponse: courierResult.rawResponse,
          updatedOn: completedOn
        };

        const quotations: DeliveryQuotation[] = await Promise.all(
          courierResult.services.map(async (service) => ({
            refNo: await this.referenceNumberGenerator.generate("DQ"),
            deliveryRequestRefNo,
            quotationAttemptRefNo: attempt.refNo,
            courierConfigurationRefNo: configuration.refNo,
            serviceCode: service.serviceCode,
            serviceName: service.serviceName,
            externalServiceCode: service.externalServiceCode,
            externalRefNo: service.externalRefNo,
            quotedAmount: service.quotedAmount,
            currencyCode: service.currencyCode,
            estimatedPickupOn: service.estimatedPickupOn,
            estimatedDeliveryOn: service.estimatedDeliveryOn,
            currentStatus: QuotationStatus.RECEIVED,
            validUntil: service.validUntil,
            isActive: true,
            createdOn: completedOn,
            updatedOn: completedOn
          }))
        );

        // 7. Persist successful results in one transaction.
        // Database errors intentionally propagate; they are not courier failures.

        await this.quotationResultUnitOfWork.execute(async (repositories) => {
          // Update the quotation attempt.
          const savedAttempt =
            await repositories.quotationAttempts.update(updatedAttempt);

          if (!savedAttempt) {
            throw new Error("Failed to update quotation attempt.");
          }

          // Save quotations and their initial status-history records.
          for (const quotation of quotations) {
            await repositories.quotations.create(quotation);

            const quotationHistory: DeliveryQuotationStatusHistory = {
              refNo: await this.referenceNumberGenerator.generate("QH"),
              deliveryQuotationRefNo: quotation.refNo,
              status: quotation.currentStatus,
              remarks: "Quotation received from courier provider.",
              changedByType: QuotationStatusChangeActorType.SYSTEM,
              changedByRef: null,
              createdOn: completedOn
            };

            await repositories.quotationStatusHistory.create(quotationHistory);
          }

          // Retrieve the latest request status inside the transaction.
          const currentRequest =
            await repositories.deliveryRequests.findByRefNo(deliveryRequestRefNo);

          if (!currentRequest) {
            throw new Error("Delivery request not found during quotation processing.");
          }

          // Only transition eligible requests to QUOTED.
          const eligibleStatuses = [
            DeliveryRequestStatus.DRAFT,
            DeliveryRequestStatus.PENDING,
            DeliveryRequestStatus.PROCESSING
          ];

          if (quotations.length > 0 && eligibleStatuses.includes(currentRequest.currentStatus)) {
            const updatedRequest = {
              ...currentRequest,
              currentStatus: DeliveryRequestStatus.QUOTED,
              updatedOn: completedOn
            };

            const savedRequest =
              await repositories.deliveryRequests.update(updatedRequest);

            if (!savedRequest) {
              throw new Error("Failed to update delivery request status.");
            }

            const requestHistory: DeliveryRequestStatusHistory = {
              refNo: await this.referenceNumberGenerator.generate("RH"),
              deliveryRequestRefNo,
              status: DeliveryRequestStatus.QUOTED,
              remarks: "Delivery quotations successfully received.",
              changedByType: StatusChangeActorType.SYSTEM,
              changedByRef: null,
              createdOn: completedOn
            };

            await repositories.deliveryRequestStatusHistory.create(requestHistory);
          }
        });


        return quotations;
      })
    );

    // 8. Combine quotations from all successful courier accounts.
    return results.flat();
  }
}
