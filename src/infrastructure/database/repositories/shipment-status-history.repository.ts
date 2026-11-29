import { Pool, PoolClient } from "pg";
import { database } from "../../../config/database.js";
import { ShipmentStatusHistory } from "../../../domain/entities/shipment-status-history.entity.js";
import { ShipmentStatus } from "../../../domain/enums/shipment-status.enum.js";
import { ShipmentStatusChangeActorType } from "../../../domain/enums/shipment-status-change-actor-type.enum.js";
import { ShipmentStatusHistoryRepository } from "../../../domain/interfaces/shipment-status-history-repository.interface.js";

interface ShipmentStatusHistoryRow {
  ref_no: string;
  shipment_ref_no: string;
  status: ShipmentStatus;
  remarks: string | null;
  changed_by_type: ShipmentStatusChangeActorType;
  changed_by_ref: string | null;
  created_on: Date;
}

export class PostgresShipmentStatusHistoryRepository
  implements ShipmentStatusHistoryRepository
{
  constructor(private readonly db: Pool | PoolClient = database) {}

  private mapToEntity(
    row: ShipmentStatusHistoryRow
  ): ShipmentStatusHistory {
    return {
      refNo: row.ref_no,
      shipmentRefNo: row.shipment_ref_no,
      status: row.status,
      remarks: row.remarks,
      changedByType: row.changed_by_type,
      changedByRef: row.changed_by_ref,
      createdOn: row.created_on
    };
  }

  async findByRefNo(
    refNo: string
  ): Promise<ShipmentStatusHistory | null> {
    const result = await this.db.query<ShipmentStatusHistoryRow>(
      `
        SELECT *
        FROM shipment_status_history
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

  async findAllByShipmentRefNo(
    shipmentRefNo: string
  ): Promise<ShipmentStatusHistory[]> {
    const result = await this.db.query<ShipmentStatusHistoryRow>(
      `
        SELECT *
        FROM shipment_status_history
        WHERE shipment_ref_no = $1
        ORDER BY created_on ASC, ref_no ASC
      `,
      [shipmentRefNo]
    );

    return result.rows.map((row) => this.mapToEntity(row));
  }

  async create(
    history: ShipmentStatusHistory
  ): Promise<ShipmentStatusHistory> {
    const result = await this.db.query<ShipmentStatusHistoryRow>(
      `
        INSERT INTO shipment_status_history (
          ref_no,
          shipment_ref_no,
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
        history.shipmentRefNo,
        history.status,
        history.remarks,
        history.changedByType,
        history.changedByRef
      ]
    );

    return this.mapToEntity(result.rows[0]);
  }
}
