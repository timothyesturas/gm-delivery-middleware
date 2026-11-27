import { DeliveryRequestStatus } from "../enums/delivery-request-status.enum.js";
import { StatusChangeActorType } from "../enums/status-change-actor-type.enum.js";

export interface DeliveryRequestStatusHistory {
  refNo: string;
  deliveryRequestRefNo: string;
  status: DeliveryRequestStatus;
  remarks: string | null;
  changedByType: StatusChangeActorType;
  changedByRef: string | null;
  createdOn: Date;
}