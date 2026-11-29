
import { ServiceCategory } from "../enums/service-category.enum.js";

export interface ShippingServiceQuote {
  readonly serviceCode: ServiceCategory;
  readonly serviceName: string;
  readonly externalServiceCode: string | null;
  readonly externalRefNo: string | null;
  readonly quotedAmount: number;
  readonly currencyCode: string;
  readonly estimatedPickupOn: Date | null;
  readonly estimatedDeliveryOn: Date | null;
  readonly validUntil: Date | null;
}

export interface ShippingQuotationResult {
  readonly services: readonly ShippingServiceQuote[];
  readonly rawResponse: unknown;
}
