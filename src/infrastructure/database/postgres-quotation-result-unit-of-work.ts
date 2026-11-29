
import { Pool, PoolClient } from "pg";
import { database } from "../../config/database.js";

import {
  QuotationResultRepositories,
  QuotationResultUnitOfWork
} from "../../domain/interfaces/quotation-result-unit-of-work.interface.js";

import { PostgresDeliveryQuotationAttemptRepository } from "./repositories/delivery-quotation-attempt.repository.js";
import { PostgresDeliveryQuotationRepository } from "./repositories/delivery-quotation.repository.js";
import { PostgresDeliveryRequestRepository } from "./repositories/delivery-request.repository.js";
import { PostgresDeliveryRequestStatusHistoryRepository } from "./repositories/delivery-request-status-history.repository.js";
import { PostgresDeliveryQuotationStatusHistoryRepository } from "./repositories/delivery-quotation-status-history.repository.js";

export class PostgresQuotationResultUnitOfWork
  implements QuotationResultUnitOfWork
{
  constructor(private readonly db: Pool = database) {}

  async execute<T>(
    operation: (repositories: QuotationResultRepositories) => Promise<T>
  ): Promise<T> {
    const client: PoolClient = await this.db.connect();

    try {
      await client.query("BEGIN");

      const repositories: QuotationResultRepositories = {
        quotationAttempts: new PostgresDeliveryQuotationAttemptRepository(client),
        quotations: new PostgresDeliveryQuotationRepository(client),
        deliveryRequests: new PostgresDeliveryRequestRepository(client),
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
