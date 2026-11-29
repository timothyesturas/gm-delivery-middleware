
import { ShipmentStatus } from "../enums/shipment-status.enum.js";

export interface CourierWebhookPayload {
  eventId: string;
  eventType: string;
  trackingNo: string | null;
  externalRefNo: string | null;
  status: ShipmentStatus;
  statusDescription: string | null;
  actualPickupOn: string | null;
  actualDeliveryOn: string | null;
}
