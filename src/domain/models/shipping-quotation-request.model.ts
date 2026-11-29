
import { DeliveryStopType } from "../enums/delivery-stop-type.enum.js";

export interface ShippingQuotationStop {
  readonly stopType: DeliveryStopType;
  readonly stopSequence: number;
  readonly addressLine: string;
  readonly city: string | null;
  readonly province: string | null;
  readonly postalCode: string | null;
  readonly countryCode: string | null;
  readonly latitude: number | null;
  readonly longitude: number | null;
}

export interface ShippingQuotationItem {
  readonly itemDescription: string;
  readonly quantity: number;
  readonly weight: number | null;
  readonly length: number | null;
  readonly width: number | null;
  readonly height: number | null;
  readonly declaredValue: number | null;
}

export interface ShippingQuotationRequest {
  readonly deliveryRequestRefNo: string;
  readonly specialInstructions: string | null;
  readonly stops: readonly ShippingQuotationStop[];
  readonly items: readonly ShippingQuotationItem[];
}
