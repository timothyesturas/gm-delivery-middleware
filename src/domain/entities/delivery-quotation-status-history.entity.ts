import { QuotationStatus } from "../enums/quotation-status.enum.js";
import { QuotationStatusChangeActorType } from "../enums/quotation-status-change-actor-type.enum.js";

export interface DeliveryQuotationStatusHistory {
  refNo: string;
  deliveryQuotationRefNo: string;
  status: QuotationStatus;
  remarks: string | null;
  changedByType: QuotationStatusChangeActorType;
  changedByRef: string | null;
  createdOn: Date;
}