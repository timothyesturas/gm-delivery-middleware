
import { ShipmentStatus } from "../enums/shipment-status.enum.js";

export interface ShippingTrackingResult {
  readonly currentStatus: ShipmentStatus;
  readonly statusDescription: string | null;
  readonly actualPickupOn: Date | null;
  readonly actualDeliveryOn: Date | null;
  readonly rawResponse: unknown;
}
