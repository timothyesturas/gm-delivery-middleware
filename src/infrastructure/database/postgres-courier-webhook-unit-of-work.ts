
import { Pool } from "pg";
import { database } from "../../config/database.js";
import {
  CourierWebhookRepositories,
  CourierWebhookUnitOfWork
} from "../../domain/interfaces/courier-webhook-unit-of-work.interface.js";
import { PostgresCourierWebhookEventRepository } from "./repositories/courier-webhook-event.repository.js";
import { PostgresShipmentRepository } from "./repositories/shipment.repository.js";
import { PostgresDeliveryQuotationRepository } from "./repositories/delivery-quotation.repository.js";
import { PostgresShipmentStatusHistoryRepository } from "./repositories/shipment-status-history.repository.js";

export class PostgresCourierWebhookUnitOfWork
  implements CourierWebhookUnitOfWork
{
  constructor(private readonly pool: Pool = database) {}

  async execute<T>(
    operation: (repositories: CourierWebhookRepositories) => Promise<T>
  ): Promise<T> {
    const client = await this.pool.connect();

    try {
      await client.query("BEGIN");

      const repositories: CourierWebhookRepositories = {
        events: new PostgresCourierWebhookEventRepository(client),
        shipments: new PostgresShipmentRepository(client),
        quotations: new PostgresDeliveryQuotationRepository(client),
        shipmentStatusHistory:
          new PostgresShipmentStatusHistoryRepository(client)
      };

      const result = await operation(repositories);

      await client.query("COMMIT");
      return result;
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }
  }
}
