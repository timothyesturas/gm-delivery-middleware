
export type CourierWebhookProcessingStatus =
  | "RECEIVED"
  | "PROCESSED"
  | "FAILED";

export interface CourierWebhookEvent {
  refNo: string;
  courierConfigurationRefNo: string;
  externalEventId: string;
  eventType: string;
  shipmentRefNo: string | null;
  processingStatus: CourierWebhookProcessingStatus;
  payload: unknown;
  errorMessage: string | null;
  receivedOn: Date;
  processedOn: Date | null;
  isActive: boolean;
  createdOn: Date;
  updatedOn: Date;
}
