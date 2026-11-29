
import { Pool, PoolClient } from "pg";
import { database } from "../../../config/database.js";
import { DeliveryQuotationAttempt } from "../../../domain/entities/delivery-quotation-attempt.entity.js";
import { QuotationAttemptStatus } from "../../../domain/enums/quotation-attempt-status.enum.js";
import { DeliveryQuotationAttemptRepository } from "../../../domain/interfaces/delivery-quotation-attempt-repository.interface.js";

interface DeliveryQuotationAttemptRow {
  ref_no: string;
  delivery_request_ref_no: string;
  courier_configuration_ref_no: string;
  current_status: QuotationAttemptStatus;
  requested_on: Date;
  completed_on: Date | null;
  duration_ms: number | null;
  error_code: string | null;
  error_message: string | null;
  raw_response: unknown | null;
  is_active: boolean;
  created_on: Date;
  updated_on: Date;
}

export class PostgresDeliveryQuotationAttemptRepository
  implements DeliveryQuotationAttemptRepository
{
  constructor(private readonly db: Pool | PoolClient = database) {}

  private mapToEntity(
    row: DeliveryQuotationAttemptRow
  ): DeliveryQuotationAttempt {
    return {
      refNo: row.ref_no,
      deliveryRequestRefNo: row.delivery_request_ref_no,
      courierConfigurationRefNo: row.courier_configuration_ref_no,
      currentStatus: row.current_status,
      requestedOn: row.requested_on,
      completedOn: row.completed_on,
      durationMs: row.duration_ms,
      errorCode: row.error_code,
      errorMessage: row.error_message,
      rawResponse: row.raw_response,
      isActive: row.is_active,
      createdOn: row.created_on,
      updatedOn: row.updated_on
    };
  }

  async findByRefNo(
    refNo: string
  ): Promise<DeliveryQuotationAttempt | null> {
    const result = await this.db.query<DeliveryQuotationAttemptRow>(
      `
        SELECT *
        FROM delivery_quotation_attempts
        WHERE ref_no = $1
        LIMIT 1
      `,
      [refNo]
    );

    if (result.rows.length === 0) {
      return null;
    }

    return this.mapToEntity(result.rows[0]);
  }

  async findAllByDeliveryRequestRefNo(
    deliveryRequestRefNo: string
  ): Promise<DeliveryQuotationAttempt[]> {
    const result = await this.db.query<DeliveryQuotationAttemptRow>(
      `
        SELECT *
        FROM delivery_quotation_attempts
        WHERE delivery_request_ref_no = $1
        ORDER BY requested_on ASC, ref_no ASC
      `,
      [deliveryRequestRefNo]
    );

    return result.rows.map((row) => this.mapToEntity(row));
  }

  async findAllByCourierConfigurationRefNo(
    courierConfigurationRefNo: string
  ): Promise<DeliveryQuotationAttempt[]> {
    const result = await this.db.query<DeliveryQuotationAttemptRow>(
      `
        SELECT *
        FROM delivery_quotation_attempts
        WHERE courier_configuration_ref_no = $1
        ORDER BY requested_on DESC, ref_no DESC
      `,
      [courierConfigurationRefNo]
    );

    return result.rows.map((row) => this.mapToEntity(row));
  }

  async create(
    attempt: DeliveryQuotationAttempt
  ): Promise<DeliveryQuotationAttempt> {
    const result = await this.db.query<DeliveryQuotationAttemptRow>(
      `
        INSERT INTO delivery_quotation_attempts (
          ref_no,
          delivery_request_ref_no,
          courier_configuration_ref_no,
          current_status,
          requested_on,
          completed_on,
          duration_ms,
          error_code,
          error_message,
          raw_response,
          is_active
        )
        VALUES (
          $1, $2, $3, $4, $5, $6, $7, $8, $9, $10::jsonb, $11
        )
        RETURNING *
      `,
      [
        attempt.refNo,
        attempt.deliveryRequestRefNo,
        attempt.courierConfigurationRefNo,
        attempt.currentStatus,
        attempt.requestedOn,
        attempt.completedOn,
        attempt.durationMs,
        attempt.errorCode,
        attempt.errorMessage,
        attempt.rawResponse === null
          ? null
          : JSON.stringify(attempt.rawResponse),
        attempt.isActive
      ]
    );

    return this.mapToEntity(result.rows[0]);
  }

  async update(
    attempt: DeliveryQuotationAttempt
  ): Promise<DeliveryQuotationAttempt | null> {
    const result = await this.db.query<DeliveryQuotationAttemptRow>(
      `
        UPDATE delivery_quotation_attempts
        SET
          delivery_request_ref_no = $2,
          courier_configuration_ref_no = $3,
          current_status = $4,
          requested_on = $5,
          completed_on = $6,
          duration_ms = $7,
          error_code = $8,
          error_message = $9,
          raw_response = $10::jsonb,
          is_active = $11,
          updated_on = CURRENT_TIMESTAMP
        WHERE ref_no = $1
        RETURNING *
      `,
      [
        attempt.refNo,
        attempt.deliveryRequestRefNo,
        attempt.courierConfigurationRefNo,
        attempt.currentStatus,
        attempt.requestedOn,
        attempt.completedOn,
        attempt.durationMs,
        attempt.errorCode,
        attempt.errorMessage,
        attempt.rawResponse === null
          ? null
          : JSON.stringify(attempt.rawResponse),
        attempt.isActive
      ]
    );

    if (result.rows.length === 0) {
      return null;
    }

    return this.mapToEntity(result.rows[0]);
  }
}
