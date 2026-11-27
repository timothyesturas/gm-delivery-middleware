
import { Pool, PoolClient } from "pg";
import { database } from "../../../config/database.js";
import { DeliveryRequestStatusHistory } from "../../../domain/entities/delivery-request-status-history.entity.js";
import { DeliveryRequestStatus } from "../../../domain/enums/delivery-request-status.enum.js";
import { StatusChangeActorType } from "../../../domain/enums/status-change-actor-type.enum.js";
import { DeliveryRequestStatusHistoryRepository } from "../../../domain/interfaces/delivery-request-status-history-repository.interface.js";

interface DeliveryRequestStatusHistoryRow {
  ref_no: string;
  delivery_request_ref_no: string;
  status: DeliveryRequestStatus;
  remarks: string | null;
  changed_by_type: StatusChangeActorType;
  changed_by_ref: string | null;
  created_on: Date;
}

export class PostgresDeliveryRequestStatusHistoryRepository
  implements DeliveryRequestStatusHistoryRepository
{
  constructor(private readonly db: Pool  | PoolClient = database) {}

  private mapToEntity(
    row: DeliveryRequestStatusHistoryRow
  ): DeliveryRequestStatusHistory {
    return {
      refNo: row.ref_no,
      deliveryRequestRefNo: row.delivery_request_ref_no,
      status: row.status,
      remarks: row.remarks,
      changedByType: row.changed_by_type,
      changedByRef: row.changed_by_ref,
      createdOn: row.created_on
    };
  }

  async findByRefNo(
    refNo: string
  ): Promise<DeliveryRequestStatusHistory | null> {
    const result = await this.db.query<DeliveryRequestStatusHistoryRow>(
      `
        SELECT *
        FROM delivery_request_status_history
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
  ): Promise<DeliveryRequestStatusHistory[]> {
    const result = await this.db.query<DeliveryRequestStatusHistoryRow>(
      `
        SELECT *
        FROM delivery_request_status_history
        WHERE delivery_request_ref_no = $1
        ORDER BY created_on ASC, ref_no ASC
      `,
      [deliveryRequestRefNo]
    );

    return result.rows.map((row) => this.mapToEntity(row));
  }

  async create(
    history: DeliveryRequestStatusHistory
  ): Promise<DeliveryRequestStatusHistory> {
    const result = await this.db.query<DeliveryRequestStatusHistoryRow>(
      `
        INSERT INTO delivery_request_status_history (
          ref_no,
          delivery_request_ref_no,
          status,
          remarks,
          changed_by_type,
          changed_by_ref
        )
        VALUES ($1, $2, $3, $4, $5, $6)
        RETURNING *
      `,
      [
        history.refNo,
        history.deliveryRequestRefNo,
        history.status,
        history.remarks,
        history.changedByType,
        history.changedByRef
      ]
    );

    return this.mapToEntity(result.rows[0]);
  }
}
