import { ShipmentStatus } from "../enums/shipment-status.enum.js";
import { ShipmentStatusChangeActorType } from "../enums/shipment-status-change-actor-type.enum.js";

export interface ShipmentStatusHistory {
  refNo: string;
  shipmentRefNo: string;
  status: ShipmentStatus;
  remarks: string | null;
  changedByType: ShipmentStatusChangeActorType;
  changedByRef: string | null;
  createdOn: Date;
}