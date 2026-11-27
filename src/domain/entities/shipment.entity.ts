import { ShipmentStatus } from "../enums/shipment-status.enum.js";

export interface Shipment {
  refNo: string;
  deliveryRequestRefNo: string;
  deliveryQuotationRefNo: string;
  externalRefNo: string | null;
  trackingNo: string | null;
  currentStatus: ShipmentStatus;
  bookedAmount: number | null;
  currencyCode: string;
  bookedOn: Date | null;
  estimatedPickupOn: Date | null;
  estimatedDeliveryOn: Date | null;
  actualPickupOn: Date | null;
  actualDeliveryOn: Date | null;
  cancelledOn: Date | null;
  cancellationReason: string | null;
  rawResponse: unknown | null;
  isActive: boolean;
  createdOn: Date;
  updatedOn: Date;
}