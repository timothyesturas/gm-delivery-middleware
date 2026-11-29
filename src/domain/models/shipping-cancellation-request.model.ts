export interface ShippingCancellationRequest {
  readonly deliveryRequestRefNo: string;
  readonly externalRefNo: string | null;
  readonly trackingNo: string | null;
  readonly cancellationReason: string | null;
}