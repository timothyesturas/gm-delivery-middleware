import { QuotationAttemptStatus } from "../enums/quotation-attempt-status.enum.js";

export interface DeliveryQuotationAttempt {
  refNo: string;
  deliveryRequestRefNo: string;
  courierConfigurationRefNo: string;
  currentStatus: QuotationAttemptStatus;
  requestedOn: Date;
  completedOn: Date | null;
  durationMs: number | null;
  errorCode: string | null;
  errorMessage: string | null;
  rawResponse: unknown | null;
  isActive: boolean;
  createdOn: Date;
  updatedOn: Date;
}