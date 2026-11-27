
import { DeliveryRequestStatus } from "../enums/delivery-request-status.enum.js";

export interface DeliveryRequest {
  refNo: string;

  merchantRefNo: string;
  merchantOrderRefNo: string | null;

  currentStatus: DeliveryRequestStatus;

  specialInstructions: string | null;

  isActive: boolean;

  createdOn: Date;
  updatedOn: Date;
}
