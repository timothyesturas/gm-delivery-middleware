
import { DeliveryQuotationAttemptRepository } from "./delivery-quotation-attempt-repository.interface.js";
import { DeliveryQuotationRepository } from "./delivery-quotation-repository.interface.js";
import { DeliveryRequestRepository } from "./delivery-request-repository.interface.js";
import { DeliveryRequestStatusHistoryRepository } from "./delivery-request-status-history-repository.interface.js";
import { DeliveryQuotationStatusHistoryRepository } from "./delivery-quotation-status-history-repository.interface.js";

export interface QuotationResultRepositories {
  quotationAttempts: DeliveryQuotationAttemptRepository;
  quotations: DeliveryQuotationRepository;
  deliveryRequests: DeliveryRequestRepository;
  deliveryRequestStatusHistory: DeliveryRequestStatusHistoryRepository;
  quotationStatusHistory: DeliveryQuotationStatusHistoryRepository;
}

export interface QuotationResultUnitOfWork {
  execute<T>(
    operation: (repositories: QuotationResultRepositories) => Promise<T>
  ): Promise<T>;
}
