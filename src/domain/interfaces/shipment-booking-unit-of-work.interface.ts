import { DeliveryRequestRepository } from "./delivery-request-repository.interface.js";
import { DeliveryQuotationRepository } from "./delivery-quotation-repository.interface.js";
import { ShipmentRepository } from "./shipment-repository.interface.js";
import { ShipmentStatusHistoryRepository } from "./shipment-status-history-repository.interface.js";
import { CourierOperationRepository } from "./courier-operation-repository.interface.js";

export interface ShipmentBookingRepositories {
  deliveryRequests: DeliveryRequestRepository;
  quotations: DeliveryQuotationRepository;
  shipments: ShipmentRepository;
  shipmentStatusHistory: ShipmentStatusHistoryRepository;
  courierOperations: CourierOperationRepository;
}

export interface ShipmentBookingUnitOfWork {
  execute<T>(
    operation: (repositories: ShipmentBookingRepositories) => Promise<T>
  ): Promise<T>;
}