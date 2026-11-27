import { QuotationStatus } from "../enums/quotation-status.enum.js";
import { ServiceCategory } from "../enums/service-category.enum.js";

export interface DeliveryQuotation {
  refNo: string;
  deliveryRequestRefNo: string;
  quotationAttemptRefNo: string;
  courierConfigurationRefNo: string;
  serviceCode: ServiceCategory;
  serviceName: string;
  externalServiceCode: string | null;
  externalRefNo: string | null;
  quotedAmount: number | null;
  currencyCode: string;
  estimatedPickupOn: Date | null;
  estimatedDeliveryOn: Date | null;
  currentStatus: QuotationStatus;
  validUntil: Date | null;
  isActive: boolean;
  createdOn: Date;
  updatedOn: Date;
}