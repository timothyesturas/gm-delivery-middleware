
import { Pool, PoolClient } from "pg";
import { database } from "../../../config/database.js";
import { DeliveryQuotationStatusHistory } from "../../../domain/entities/delivery-quotation-status-history.entity.js";
import { QuotationStatus } from "../../../domain/enums/quotation-status.enum.js";
import { QuotationStatusChangeActorType } from "../../../domain/enums/quotation-status-change-actor-type.enum.js";
import { DeliveryQuotationStatusHistoryRepository } from "../../../domain/interfaces/delivery-quotation-status-history-repository.interface.js";

interface DeliveryQuotationStatusHistoryRow {
  ref_no: string;
  delivery_quotation_ref_no: string;
  status: QuotationStatus;
  remarks: string | null;
  changed_by_type: QuotationStatusChangeActorType;
  changed_by_ref: string | null;
  created_on: Date;
}

export class PostgresDeliveryQuotationStatusHistoryRepository
  implements DeliveryQuotationStatusHistoryRepository
{
  constructor(private readonly db: Pool | PoolClient = database) {}

  private mapToEntity(
    row: DeliveryQuotationStatusHistoryRow
  ): DeliveryQuotationStatusHistory {
    return {
      refNo: row.ref_no,
      deliveryQuotationRefNo: row.delivery_quotation_ref_no,
      status: row.status,
      remarks: row.remarks,
      changedByType: row.changed_by_type,
      changedByRef: row.changed_by_ref,
      createdOn: row.created_on
    };
  }

  async findByRefNo(
    refNo: string
  ): Promise<DeliveryQuotationStatusHistory | null> {
    const result = await this.db.query<DeliveryQuotationStatusHistoryRow>(
      `
        SELECT *
        FROM delivery_quotation_status_history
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

  async findAllByDeliveryQuotationRefNo(
    deliveryQuotationRefNo: string
  ): Promise<DeliveryQuotationStatusHistory[]> {
    const result = await this.db.query<DeliveryQuotationStatusHistoryRow>(
      `
        SELECT *
        FROM delivery_quotation_status_history
        WHERE delivery_quotation_ref_no = $1
        ORDER BY created_on ASC, ref_no ASC
      `,
      [deliveryQuotationRefNo]
    );

    return result.rows.map((row) => this.mapToEntity(row));
  }

  async create(
    history: DeliveryQuotationStatusHistory
  ): Promise<DeliveryQuotationStatusHistory> {
    const result = await this.db.query<DeliveryQuotationStatusHistoryRow>(
      `
        INSERT INTO delivery_quotation_status_history (
          ref_no,
          delivery_quotation_ref_no,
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
        history.deliveryQuotationRefNo,
        history.status,
        history.remarks,
        history.changedByType,
        history.changedByRef
      ]
    );

    return this.mapToEntity(result.rows[0]);
  }
}
