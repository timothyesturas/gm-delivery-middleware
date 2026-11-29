
import { CourierWebhookEventRepository } from "./courier-webhook-event-repository.interface.js";
import { DeliveryQuotationRepository } from "./delivery-quotation-repository.interface.js";
import { ShipmentRepository } from "./shipment-repository.interface.js";
import { ShipmentStatusHistoryRepository } from "./shipment-status-history-repository.interface.js";

export interface CourierWebhookRepositories {
  events: CourierWebhookEventRepository;
  shipments: ShipmentRepository;
  quotations: DeliveryQuotationRepository;
  shipmentStatusHistory: ShipmentStatusHistoryRepository;
}

export interface CourierWebhookUnitOfWork {
  execute<T>(
    operation: (repositories: CourierWebhookRepositories) => Promise<T>
  ): Promise<T>;
}
