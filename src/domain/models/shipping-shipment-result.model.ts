
export interface ShippingShipmentResult {
  readonly externalRefNo: string | null;
  readonly trackingNo: string | null;
  readonly bookedAmount: number;
  readonly currencyCode: string;
  readonly bookedOn: Date;
  readonly estimatedPickupOn: Date | null;
  readonly estimatedDeliveryOn: Date | null;
  readonly rawResponse: unknown;
}
