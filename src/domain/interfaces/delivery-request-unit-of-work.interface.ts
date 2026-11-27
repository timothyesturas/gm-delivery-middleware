
import { DeliveryRequestRepository } from "./delivery-request-repository.interface.js";
import { DeliveryStopRepository } from "./delivery-stop-repository.interface.js";
import { DeliveryItemRepository } from "./delivery-item-repository.interface.js";
import { DeliveryRequestStatusHistoryRepository } from "./delivery-request-status-history-repository.interface.js";

export interface DeliveryRequestRepositories {
  deliveryRequests: DeliveryRequestRepository;
  deliveryStops: DeliveryStopRepository;
  deliveryItems: DeliveryItemRepository;
  deliveryRequestStatusHistory: DeliveryRequestStatusHistoryRepository;
}

export interface DeliveryRequestUnitOfWork {
  execute<T>(
    operation: (
      repositories: DeliveryRequestRepositories
    ) => Promise<T>
  ): Promise<T>;
}
