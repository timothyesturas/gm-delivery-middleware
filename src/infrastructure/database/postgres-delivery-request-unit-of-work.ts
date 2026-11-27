
import { Pool } from "pg";
import { database } from "../../config/database.js";

import {
  DeliveryRequestUnitOfWork,
  DeliveryRequestRepositories
} from "../../domain/interfaces/delivery-request-unit-of-work.interface.js";

import { PostgresDeliveryRequestRepository } from "./repositories/delivery-request.repository.js";
import { PostgresDeliveryStopRepository } from "./repositories/delivery-stop.repository.js";
import { PostgresDeliveryItemRepository } from "./repositories/delivery-item.repository.js";
import { PostgresDeliveryRequestStatusHistoryRepository } from "./repositories/delivery-request-status-history.repository.js";

export class PostgresDeliveryRequestUnitOfWork
  implements DeliveryRequestUnitOfWork
{
  constructor(private readonly db: Pool = database) {}

  async execute<T>(
    operation: (
      repositories: DeliveryRequestRepositories
    ) => Promise<T>
  ): Promise<T> {
    const client = await this.db.connect();

    try {
      await client.query("BEGIN");

      const repositories: DeliveryRequestRepositories = {
        deliveryRequests: new PostgresDeliveryRequestRepository(client),
        deliveryStops: new PostgresDeliveryStopRepository(client),
        deliveryItems: new PostgresDeliveryItemRepository(client),
        deliveryRequestStatusHistory:
          new PostgresDeliveryRequestStatusHistoryRepository(client)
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
