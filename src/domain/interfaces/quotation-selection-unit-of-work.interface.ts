import { DeliveryRequestRepository } from "./delivery-request-repository.interface.js";
import { DeliveryQuotationRepository } from "./delivery-quotation-repository.interface.js";
import { DeliveryRequestStatusHistoryRepository } from "./delivery-request-status-history-repository.interface.js";
import { DeliveryQuotationStatusHistoryRepository } from "./delivery-quotation-status-history-repository.interface.js";

export interface QuotationSelectionRepositories {
  deliveryRequests: DeliveryRequestRepository;
  quotations: DeliveryQuotationRepository;
  deliveryRequestStatusHistory: DeliveryRequestStatusHistoryRepository;
  quotationStatusHistory: DeliveryQuotationStatusHistoryRepository;
}

export interface QuotationSelectionUnitOfWork {
  execute<T>(
    operation: (
      repositories: QuotationSelectionRepositories
    ) => Promise<T>
  ): Promise<T>;
}