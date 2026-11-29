
import { Pool } from "pg";
import { database } from "../../config/database.js";

import {
  ShipmentTrackingRepositories,
  ShipmentTrackingUnitOfWork
} from "../../domain/interfaces/shipment-tracking-unit-of-work.interface.js";

import { PostgresShipmentRepository } from "./repositories/shipment.repository.js";
import { PostgresShipmentStatusHistoryRepository } from "./repositories/shipment-status-history.repository.js";

export class PostgresShipmentTrackingUnitOfWork
  implements ShipmentTrackingUnitOfWork
{
  constructor(private readonly db: Pool = database) {}

  async execute<T>(
    operation: (repositories: ShipmentTrackingRepositories) => Promise<T>
  ): Promise<T> {
    const client = await this.db.connect();

    try {
      await client.query("BEGIN");

      const repositories: ShipmentTrackingRepositories = {
        shipments: new PostgresShipmentRepository(client),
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
