import { Pool } from "pg";
import { database } from "../../config/database.js";

import {
  ShipmentBookingRepositories,
  ShipmentBookingUnitOfWork
} from "../../domain/interfaces/shipment-booking-unit-of-work.interface.js";

import { PostgresDeliveryRequestRepository } from "./repositories/delivery-request.repository.js";
import { PostgresShipmentRepository } from "./repositories/shipment.repository.js";
import { PostgresShipmentStatusHistoryRepository } from "./repositories/shipment-status-history.repository.js";
import { PostgresDeliveryQuotationRepository } from "./repositories/delivery-quotation.repository.js";
import { PostgresCourierOperationRepository } from "./repositories/courier-operation.repository.js";

export class PostgresShipmentBookingUnitOfWork
  implements ShipmentBookingUnitOfWork {
  constructor(private readonly db: Pool = database) {}

  async execute<T>(
    operation: (repositories: ShipmentBookingRepositories) => Promise<T>
  ): Promise<T> {
    const client = await this.db.connect();

    try {
      await client.query("BEGIN");

      const repositories: ShipmentBookingRepositories = {
        deliveryRequests: new PostgresDeliveryRequestRepository(client),
        quotations: new PostgresDeliveryQuotationRepository(client),
        shipments: new PostgresShipmentRepository(client),
        shipmentStatusHistory:
          new PostgresShipmentStatusHistoryRepository(client),
        courierOperations: new PostgresCourierOperationRepository(client)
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