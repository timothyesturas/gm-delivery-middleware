import { CourierOperationType } from "../enums/courier-operation-type.enum.js";
import { CourierOperationStatus } from "../enums/courier-operation-status.enum.js";

export interface CourierOperation {
  refNo: string;
  shipmentRefNo: string;
  operationType: CourierOperationType;
  idempotencyKey: string;
  processingStatus: CourierOperationStatus;
  attemptCount: number;
  maxAttempts: number;
  nextAttemptOn: Date | null;
  requestPayload: unknown;
  responsePayload: unknown | null;
  errorMessage: string | null;
  startedOn: Date | null;
  completedOn: Date | null;
  isActive: boolean;
  createdOn: Date;
  updatedOn: Date;
}