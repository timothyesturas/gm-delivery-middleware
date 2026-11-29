
import { Shipment } from "../entities/shipment.entity.js";

export interface ShipmentRepository {
  findByRefNo(refNo: string): Promise<Shipment | null>;

  findByDeliveryRequestRefNo(
    deliveryRequestRefNo: string
  ): Promise<Shipment | null>;

  findByTrackingNo(trackingNo: string): Promise<Shipment | null>;

  findByExternalRefNo(
    externalRefNo: string
  ): Promise<Shipment | null>;

  findByRefNoForUpdate(refNo: string): Promise<Shipment | null>;
  
  findAllByCurrentStatus(status: string): Promise<Shipment[]>;

  create(shipment: Shipment): Promise<Shipment>;

  update(shipment: Shipment): Promise<Shipment | null>;
}
