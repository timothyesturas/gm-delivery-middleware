import { Pool } from "pg";
import { database } from "../../config/database.js";

import {
  QuotationSelectionRepositories,
  QuotationSelectionUnitOfWork
} from "../../domain/interfaces/quotation-selection-unit-of-work.interface.js";

import { PostgresDeliveryRequestRepository } from "./repositories/delivery-request.repository.js";
import { PostgresDeliveryQuotationRepository } from "./repositories/delivery-quotation.repository.js";
import { PostgresDeliveryRequestStatusHistoryRepository } from "./repositories/delivery-request-status-history.repository.js";
import { PostgresDeliveryQuotationStatusHistoryRepository } from "./repositories/delivery-quotation-status-history.repository.js";

export class PostgresQuotationSelectionUnitOfWork
  implements QuotationSelectionUnitOfWork
{
  constructor(private readonly db: Pool = database) {}

  async execute<T>(
    operation: (
      repositories: QuotationSelectionRepositories
    ) => Promise<T>
  ): Promise<T> {
    const client = await this.db.connect();

    try {
      await client.query("BEGIN");

      const repositories: QuotationSelectionRepositories = {
        deliveryRequests: new PostgresDeliveryRequestRepository(client),
        quotations: new PostgresDeliveryQuotationRepository(client),
        deliveryRequestStatusHistory:
          new PostgresDeliveryRequestStatusHistoryRepository(client),
        quotationStatusHistory:
          new PostgresDeliveryQuotationStatusHistoryRepository(client)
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