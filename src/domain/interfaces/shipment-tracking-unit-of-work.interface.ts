
import { ShipmentRepository } from "./shipment-repository.interface.js";
import { ShipmentStatusHistoryRepository } from "./shipment-status-history-repository.interface.js";

export interface ShipmentTrackingRepositories {
  shipments: ShipmentRepository;
  shipmentStatusHistory: ShipmentStatusHistoryRepository;
}

export interface ShipmentTrackingUnitOfWork {
  execute<T>(
    operation: (repositories: ShipmentTrackingRepositories) => Promise<T>
  ): Promise<T>;
}
