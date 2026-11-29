
import { CourierWebhookEvent } from "../entities/courier-webhook-event.entity.js";

export interface CourierWebhookEventRepository {
  createIfNotExists(
    event: CourierWebhookEvent
  ): Promise<CourierWebhookEvent | null>;

  update(
    event: CourierWebhookEvent
  ): Promise<CourierWebhookEvent | null>;
}
