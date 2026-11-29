
export interface ShippingTrackingRequest {
  readonly deliveryRequestRefNo: string;
  readonly externalRefNo: string | null;
  readonly trackingNo: string | null;
}
