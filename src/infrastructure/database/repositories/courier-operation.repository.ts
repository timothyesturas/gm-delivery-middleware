import { Pool, PoolClient } from "pg";
import { database } from "../../../config/database.js";

import { CourierOperation } from "../../../domain/entities/courier-operation.entity.js";
import { CourierOperationRepository } from "../../../domain/interfaces/courier-operation-repository.interface.js";
import { CourierOperationType } from "../../../domain/enums/courier-operation-type.enum.js";
import { CourierOperationStatus } from "../../../domain/enums/courier-operation-status.enum.js";

interface CourierOperationRow {
    ref_no: string;
    shipment_ref_no: string;
    operation_type: CourierOperationType;
    idempotency_key: string;
    processing_status: CourierOperationStatus;
    attempt_count: number;
    max_attempts: number;
    next_attempt_on: Date | null;
    request_payload: unknown;
    response_payload: unknown | null;
    error_message: string | null;
    started_on: Date | null;
    completed_on: Date | null;
    is_active: boolean;
    created_on: Date;
    updated_on: Date;
}

export class PostgresCourierOperationRepository
    implements CourierOperationRepository {
    constructor(
        private readonly db: Pool | PoolClient = database
    ) { }

    private mapToEntity(row: CourierOperationRow): CourierOperation {
        return {
            refNo: row.ref_no,
            shipmentRefNo: row.shipment_ref_no,
            operationType: row.operation_type,
            idempotencyKey: row.idempotency_key,
            processingStatus: row.processing_status,
            attemptCount: row.attempt_count,
            maxAttempts: row.max_attempts,
            nextAttemptOn: row.next_attempt_on,
            requestPayload: row.request_payload,
            responsePayload: row.response_payload,
            errorMessage: row.error_message,
            startedOn: row.started_on,
            completedOn: row.completed_on,
            isActive: row.is_active,
            createdOn: row.created_on,
            updatedOn: row.updated_on
        };
    }

    async findByRefNo(refNo: string): Promise<CourierOperation | null> {
        const result = await this.db.query<CourierOperationRow>(
            `SELECT * FROM courier_operations WHERE ref_no = $1 LIMIT 1`,
            [refNo]
        );

        return result.rows.length
            ? this.mapToEntity(result.rows[0])
            : null;
    }

    async findByShipmentAndType(
        shipmentRefNo: string,
        operationType: CourierOperationType
    ): Promise<CourierOperation | null> {
        const result = await this.db.query<CourierOperationRow>(
            `
        SELECT *
        FROM courier_operations
        WHERE shipment_ref_no = $1
          AND operation_type = $2
          AND is_active = TRUE
        LIMIT 1
      `,
            [shipmentRefNo, operationType]
        );

        return result.rows.length
            ? this.mapToEntity(result.rows[0])
            : null;
    }

    async create(operation: CourierOperation): Promise<CourierOperation> {
        const result = await this.db.query<CourierOperationRow>(
            `
        INSERT INTO courier_operations (
          ref_no,
          shipment_ref_no,
          operation_type,
          idempotency_key,
          processing_status,
          attempt_count,
          max_attempts,
          next_attempt_on,
          request_payload,
          response_payload,
          error_message,
          started_on,
          completed_on,
          is_active
        )
        VALUES (
          $1, $2, $3, $4, $5, $6, $7, $8,
          $9::jsonb, $10::jsonb, $11, $12, $13, $14
        )
        RETURNING *
      `,
            [
                operation.refNo,
                operation.shipmentRefNo,
                operation.operationType,
                operation.idempotencyKey,
                operation.processingStatus,
                operation.attemptCount,
                operation.maxAttempts,
                operation.nextAttemptOn,
                JSON.stringify(operation.requestPayload),
                operation.responsePayload === null
                    ? null
                    : JSON.stringify(operation.responsePayload),
                operation.errorMessage,
                operation.startedOn,
                operation.completedOn,
                operation.isActive
            ]
        );

        return this.mapToEntity(result.rows[0]);
    }

    async update(operation: CourierOperation): Promise<CourierOperation | null> {
        const result = await this.db.query<CourierOperationRow>(
            `
        UPDATE courier_operations
        SET
          processing_status = $2,
          attempt_count = $3,
          max_attempts = $4,
          next_attempt_on = $5,
          request_payload = $6::jsonb,
          response_payload = $7::jsonb,
          error_message = $8,
          started_on = $9,
          completed_on = $10,
          is_active = $11,
          updated_on = CURRENT_TIMESTAMP
        WHERE ref_no = $1
        RETURNING *
      `,
            [
                operation.refNo,
                operation.processingStatus,
                operation.attemptCount,
                operation.maxAttempts,
                operation.nextAttemptOn,
                JSON.stringify(operation.requestPayload),
                operation.responsePayload === null
                    ? null
                    : JSON.stringify(operation.responsePayload),
                operation.errorMessage,
                operation.startedOn,
                operation.completedOn,
                operation.isActive
            ]
        );

        return result.rows.length
            ? this.mapToEntity(result.rows[0])
            : null;
    }

    async recoverInterrupted(staleBefore: Date): Promise<number> {
        const result = await this.db.query(
            `
      UPDATE courier_operations
      SET
        processing_status = CASE
          WHEN processing_status = 'PENDING' THEN 'FAILED'
          ELSE 'RECONCILIATION_REQUIRED'
        END,
        error_message = CASE
          WHEN processing_status = 'PENDING'
            THEN 'Operation interrupted before courier processing started.'
          ELSE 'Operation interrupted while courier processing was in progress. Reconciliation is required.'
        END,
        completed_on = CURRENT_TIMESTAMP,
        updated_on = CURRENT_TIMESTAMP
      WHERE processing_status IN ('PENDING', 'PROCESSING')
        AND created_on < $1
        AND is_active = TRUE
      RETURNING ref_no
    `,
            [staleBefore]
        );

        return result.rowCount ?? 0;
    }
}