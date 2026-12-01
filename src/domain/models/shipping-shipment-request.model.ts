import { DeliveryStopType } from "../enums/delivery-stop-type.enum.js";
import { ServiceCategory } from "../enums/service-category.enum.js";

export interface ShippingShipmentStop {
  readonly stopType: DeliveryStopType;
  readonly stopSequence: number;
  readonly contactName: string | null;
  readonly contactPhone: string | null;
  readonly addressLine: string;
  readonly city: string | null;
  readonly province: string | null;
  readonly postalCode: string | null;
  readonly countryCode: string | null;
  readonly latitude: number | null;
  readonly longitude: number | null;
  readonly specialInstructions: string | null;
}

export interface ShippingShipmentItem {
  readonly itemDescription: string;
  readonly quantity: number;
  readonly weight: number | null;
  readonly length: number | null;
  readonly width: number | null;
  readonly height: number | null;
  readonly declaredValue: number | null;
}

export interface ShippingShipmentRequest {
  readonly deliveryRequestRefNo: string;
  readonly deliveryQuotationRefNo: string;
  readonly serviceCode: ServiceCategory;
  readonly serviceName: string;
  readonly externalServiceCode: string | null;
  readonly specialInstructions: string | null;
  readonly providerQuotationData: unknown | null;
  readonly stops: readonly ShippingShipmentStop[];
  readonly items: readonly ShippingShipmentItem[];
}
