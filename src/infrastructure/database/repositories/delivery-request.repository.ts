import { Pool, PoolClient } from "pg";
import { database } from "../../../config/database.js";
import { DeliveryRequest } from "../../../domain/entities/delivery-request.entity.js";
import { DeliveryRequestRepository } from "../../../domain/interfaces/delivery-request-repository.interface.js";
import { DeliveryRequestStatus } from "../../../domain/enums/delivery-request-status.enum.js";

interface DeliveryRequestRow {
  ref_no: string;
  merchant_ref_no: string;
  merchant_order_ref_no: string | null;
  current_status: DeliveryRequestStatus
  special_instructions: string | null;
  is_active: boolean;
  created_on: Date;
  updated_on: Date;
}

export class PostgresDeliveryRequestRepository
  implements DeliveryRequestRepository {
  constructor(
    private readonly db: Pool | PoolClient = database
  ) { }

  private mapToEntity(row: DeliveryRequestRow): DeliveryRequest {
    return {
      refNo: row.ref_no,
      merchantRefNo: row.merchant_ref_no,
      merchantOrderRefNo: row.merchant_order_ref_no,
      currentStatus: row.current_status,
      specialInstructions: row.special_instructions,
      isActive: row.is_active,
      createdOn: row.created_on,
      updatedOn: row.updated_on
    };
  }

  async findByRefNo(
    refNo: string
  ): Promise<DeliveryRequest | null> {
    const result = await this.db.query<DeliveryRequestRow>(
      `
        SELECT *
        FROM delivery_requests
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

  async findByRefNoForUpdate(
    refNo: string
  ): Promise<DeliveryRequest | null> {
    const result = await this.db.query<DeliveryRequestRow>(
      `
      SELECT *
      FROM delivery_requests
      WHERE ref_no = $1
      LIMIT 1
      FOR UPDATE
    `,
      [refNo]
    );

    if (result.rows.length === 0) {
      return null;
    }

    return this.mapToEntity(result.rows[0]);
  }

  async findByMerchantOrderRefNo(
    merchantRefNo: string,
    merchantOrderRefNo: string
  ): Promise<DeliveryRequest | null> {
    const result = await this.db.query<DeliveryRequestRow>(
      `
        SELECT *
        FROM delivery_requests
        WHERE merchant_ref_no = $1
          AND merchant_order_ref_no = $2
        LIMIT 1
      `,
      [merchantRefNo, merchantOrderRefNo]
    );

    if (result.rows.length === 0) {
      return null;
    }

    return this.mapToEntity(result.rows[0]);
  }

  async findAllByMerchantRefNo(
    merchantRefNo: string
  ): Promise<DeliveryRequest[]> {
    const result = await this.db.query<DeliveryRequestRow>(
      `
        SELECT *
        FROM delivery_requests
        WHERE merchant_ref_no = $1
        ORDER BY created_on DESC
      `,
      [merchantRefNo]
    );

    return result.rows.map((row) => this.mapToEntity(row));
  }

  async create(
    deliveryRequest: DeliveryRequest
  ): Promise<DeliveryRequest> {
    const result = await this.db.query<DeliveryRequestRow>(
      `
        INSERT INTO delivery_requests (
          ref_no,
          merchant_ref_no,
          merchant_order_ref_no,
          current_status,
          special_instructions,
          is_active
        )
        VALUES ($1, $2, $3, $4, $5, $6)
        RETURNING *
      `,
      [
        deliveryRequest.refNo,
        deliveryRequest.merchantRefNo,
        deliveryRequest.merchantOrderRefNo,
        deliveryRequest.currentStatus,
        deliveryRequest.specialInstructions,
        deliveryRequest.isActive
      ]
    );

    return this.mapToEntity(result.rows[0]);
  }

  async update(
    deliveryRequest: DeliveryRequest
  ): Promise<DeliveryRequest | null> {
    const result = await this.db.query<DeliveryRequestRow>(
      `
        UPDATE delivery_requests
        SET
          merchant_ref_no = $2,
          merchant_order_ref_no = $3,
          current_status = $4,
          special_instructions = $5,
          is_active = $6,
          updated_on = CURRENT_TIMESTAMP
        WHERE ref_no = $1
        RETURNING *
      `,
      [
        deliveryRequest.refNo,
        deliveryRequest.merchantRefNo,
        deliveryRequest.merchantOrderRefNo,
        deliveryRequest.currentStatus,
        deliveryRequest.specialInstructions,
        deliveryRequest.isActive
      ]
    );

    if (result.rows.length === 0) {
      return null;
    }

    return this.mapToEntity(result.rows[0]);
  }
}
