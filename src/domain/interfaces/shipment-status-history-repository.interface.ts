
import { ShipmentStatusHistory } from "../entities/shipment-status-history.entity.js";

export interface ShipmentStatusHistoryRepository {
  findByRefNo(
    refNo: string
  ): Promise<ShipmentStatusHistory | null>;

  findAllByShipmentRefNo(
    shipmentRefNo: string
  ): Promise<ShipmentStatusHistory[]>;

  create(
    history: ShipmentStatusHistory
  ): Promise<ShipmentStatusHistory>;
}
