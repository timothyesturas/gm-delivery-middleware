import { Pool, PoolClient } from "pg";
import { database } from "../../../config/database.js";
import { Shipment } from "../../../domain/entities/shipment.entity.js";
import { ShipmentStatus } from "../../../domain/enums/shipment-status.enum.js";
import { ShipmentRepository } from "../../../domain/interfaces/shipment-repository.interface.js";

interface ShipmentRow {
  ref_no: string;
  delivery_request_ref_no: string;
  delivery_quotation_ref_no: string;
  external_ref_no: string | null;
  tracking_no: string | null;
  current_status: ShipmentStatus;
  booked_amount: string | null;
  currency_code: string;
  booked_on: Date | null;
  estimated_pickup_on: Date | null;
  estimated_delivery_on: Date | null;
  actual_pickup_on: Date | null;
  actual_delivery_on: Date | null;
  cancelled_on: Date | null;
  cancellation_reason: string | null;
  raw_response: unknown | null;
  is_active: boolean;
  created_on: Date;
  updated_on: Date;
}

export class PostgresShipmentRepository
  implements ShipmentRepository {
  constructor(private readonly db: Pool | PoolClient = database) { }

  private mapToEntity(row: ShipmentRow): Shipment {
    return {
      refNo: row.ref_no,
      deliveryRequestRefNo: row.delivery_request_ref_no,
      deliveryQuotationRefNo: row.delivery_quotation_ref_no,
      externalRefNo: row.external_ref_no,
      trackingNo: row.tracking_no,
      currentStatus: row.current_status,
      bookedAmount:
        row.booked_amount === null
          ? null
          : Number(row.booked_amount),
      currencyCode: row.currency_code,
      bookedOn: row.booked_on,
      estimatedPickupOn: row.estimated_pickup_on,
      estimatedDeliveryOn: row.estimated_delivery_on,
      actualPickupOn: row.actual_pickup_on,
      actualDeliveryOn: row.actual_delivery_on,
      cancelledOn: row.cancelled_on,
      cancellationReason: row.cancellation_reason,
      rawResponse: row.raw_response,
      isActive: row.is_active,
      createdOn: row.created_on,
      updatedOn: row.updated_on
    };
  }

  async findByRefNo(refNo: string): Promise<Shipment | null> {
    const result = await this.db.query<ShipmentRow>(
      `
        SELECT *
        FROM shipments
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

  async findByDeliveryRequestRefNo(
    deliveryRequestRefNo: string
  ): Promise<Shipment | null> {
    const result = await this.db.query<ShipmentRow>(
      `
        SELECT *
        FROM shipments
        WHERE delivery_request_ref_no = $1
        ORDER BY created_on DESC
        LIMIT 1
      `,
      [deliveryRequestRefNo]
    );

    if (result.rows.length === 0) {
      return null;
    }

    return this.mapToEntity(result.rows[0]);
  }

  async findByTrackingNo(
    trackingNo: string
  ): Promise<Shipment | null> {
    const result = await this.db.query<ShipmentRow>(
      `
        SELECT *
        FROM shipments
        WHERE tracking_no = $1
        LIMIT 1
      `,
      [trackingNo]
    );

    if (result.rows.length === 0) {
      return null;
    }

    return this.mapToEntity(result.rows[0]);
  }

  async findByExternalRefNo(
    externalRefNo: string
  ): Promise<Shipment | null> {
    const result = await this.db.query<ShipmentRow>(
      `
        SELECT *
        FROM shipments
        WHERE external_ref_no = $1
        LIMIT 1
      `,
      [externalRefNo]
    );

    if (result.rows.length === 0) {
      return null;
    }

    return this.mapToEntity(result.rows[0]);
  }

  async findByRefNoForUpdate(refNo: string): Promise<Shipment | null> {
    await this.db.query(
      `SELECT ref_no
     FROM shipments
     WHERE ref_no = $1
     FOR UPDATE`,
      [refNo]
    );

    return this.findByRefNo(refNo);
  }

  async findAllByCurrentStatus(
    status: string
  ): Promise<Shipment[]> {
    const result = await this.db.query<ShipmentRow>(
      `
        SELECT *
        FROM shipments
        WHERE current_status = $1
        ORDER BY created_on DESC
      `,
      [status]
    );

    return result.rows.map((row) => this.mapToEntity(row));
  }

  async create(shipment: Shipment): Promise<Shipment> {
    const result = await this.db.query<ShipmentRow>(
      `
        INSERT INTO shipments (
          ref_no,
          delivery_request_ref_no,
          delivery_quotation_ref_no,
          external_ref_no,
          tracking_no,
          current_status,
          booked_amount,
          currency_code,
          booked_on,
          estimated_pickup_on,
          estimated_delivery_on,
          actual_pickup_on,
          actual_delivery_on,
          cancelled_on,
          cancellation_reason,
          raw_response,
          is_active
        )
        VALUES (
          $1, $2, $3, $4, $5, $6, $7, $8, $9,
          $10, $11, $12, $13, $14, $15, $16::jsonb, $17
        )
        RETURNING *
      `,
      [
        shipment.refNo,
        shipment.deliveryRequestRefNo,
        shipment.deliveryQuotationRefNo,
        shipment.externalRefNo,
        shipment.trackingNo,
        shipment.currentStatus,
        shipment.bookedAmount,
        shipment.currencyCode,
        shipment.bookedOn,
        shipment.estimatedPickupOn,
        shipment.estimatedDeliveryOn,
        shipment.actualPickupOn,
        shipment.actualDeliveryOn,
        shipment.cancelledOn,
        shipment.cancellationReason,
        shipment.rawResponse === null
          ? null
          : JSON.stringify(shipment.rawResponse),
        shipment.isActive
      ]
    );

    return this.mapToEntity(result.rows[0]);
  }

  async update(shipment: Shipment): Promise<Shipment | null> {
    const result = await this.db.query<ShipmentRow>(
      `
        UPDATE shipments
        SET
          delivery_request_ref_no = $2,
          delivery_quotation_ref_no = $3,
          external_ref_no = $4,
          tracking_no = $5,
          current_status = $6,
          booked_amount = $7,
          currency_code = $8,
          booked_on = $9,
          estimated_pickup_on = $10,
          estimated_delivery_on = $11,
          actual_pickup_on = $12,
          actual_delivery_on = $13,
          cancelled_on = $14,
          cancellation_reason = $15,
          raw_response = $16::jsonb,
          is_active = $17,
          updated_on = CURRENT_TIMESTAMP
        WHERE ref_no = $1
        RETURNING *
      `,
      [
        shipment.refNo,
        shipment.deliveryRequestRefNo,
        shipment.deliveryQuotationRefNo,
        shipment.externalRefNo,
        shipment.trackingNo,
        shipment.currentStatus,
        shipment.bookedAmount,
        shipment.currencyCode,
        shipment.bookedOn,
        shipment.estimatedPickupOn,
        shipment.estimatedDeliveryOn,
        shipment.actualPickupOn,
        shipment.actualDeliveryOn,
        shipment.cancelledOn,
        shipment.cancellationReason,
        shipment.rawResponse === null
          ? null
          : JSON.stringify(shipment.rawResponse),
        shipment.isActive
      ]
    );

    if (result.rows.length === 0) {
      return null;
    }

    return this.mapToEntity(result.rows[0]);
  }
}
