
import { Pool, PoolClient } from "pg";
import { database } from "../../../config/database.js";
import { CourierWebhookEvent } from "../../../domain/entities/courier-webhook-event.entity.js";
import { CourierWebhookEventRepository } from "../../../domain/interfaces/courier-webhook-event-repository.interface.js";

interface CourierWebhookEventRow {
  ref_no: string;
  courier_configuration_ref_no: string;
  external_event_id: string;
  event_type: string;
  shipment_ref_no: string | null;
  processing_status: "RECEIVED" | "PROCESSED" | "FAILED";
  payload: unknown;
  error_message: string | null;
  received_on: Date;
  processed_on: Date | null;
  is_active: boolean;
  created_on: Date;
  updated_on: Date;
}

export class PostgresCourierWebhookEventRepository
  implements CourierWebhookEventRepository
{
  constructor(
    private readonly db: Pool | PoolClient = database
  ) {}

  private mapToEntity(row: CourierWebhookEventRow): CourierWebhookEvent {
    return {
      refNo: row.ref_no,
      courierConfigurationRefNo: row.courier_configuration_ref_no,
      externalEventId: row.external_event_id,
      eventType: row.event_type,
      shipmentRefNo: row.shipment_ref_no,
      processingStatus: row.processing_status,
      payload: row.payload,
      errorMessage: row.error_message,
      receivedOn: row.received_on,
      processedOn: row.processed_on,
      isActive: row.is_active,
      createdOn: row.created_on,
      updatedOn: row.updated_on
    };
  }

  async createIfNotExists(
    event: CourierWebhookEvent
  ): Promise<CourierWebhookEvent | null> {
    const result = await this.db.query<CourierWebhookEventRow>(
      `INSERT INTO courier_webhook_events (
        ref_no,
        courier_configuration_ref_no,
        external_event_id,
        event_type,
        shipment_ref_no,
        processing_status,
        payload,
        error_message,
        received_on,
        processed_on,
        is_active
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
      ON CONFLICT (courier_configuration_ref_no, external_event_id)
      DO NOTHING
      RETURNING *`,
      [
        event.refNo,
        event.courierConfigurationRefNo,
        event.externalEventId,
        event.eventType,
        event.shipmentRefNo,
        event.processingStatus,
        JSON.stringify(event.payload),
        event.errorMessage,
        event.receivedOn,
        event.processedOn,
        event.isActive
      ]
    );

    return result.rows[0] ? this.mapToEntity(result.rows[0]) : null;
  }

  async update(
    event: CourierWebhookEvent
  ): Promise<CourierWebhookEvent | null> {
    const result = await this.db.query<CourierWebhookEventRow>(
      `UPDATE courier_webhook_events
       SET
         shipment_ref_no = $2,
         processing_status = $3,
         payload = $4,
         error_message = $5,
         processed_on = $6,
         updated_on = CURRENT_TIMESTAMP
       WHERE ref_no = $1
       RETURNING *`,
      [
        event.refNo,
        event.shipmentRefNo,
        event.processingStatus,
        JSON.stringify(event.payload),
        event.errorMessage,
        event.processedOn
      ]
    );

    return result.rows[0] ? this.mapToEntity(result.rows[0]) : null;
  }
}
