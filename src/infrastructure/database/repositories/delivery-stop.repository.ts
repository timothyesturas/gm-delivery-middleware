import { Pool, PoolClient } from "pg";
import { database } from "../../../config/database.js";
import { DeliveryStop } from "../../../domain/entities/delivery-stop.entity.js";
import { DeliveryStopType } from "../../../domain/enums/delivery-stop-type.enum.js";
import { DeliveryStopRepository } from "../../../domain/interfaces/delivery-stop-repository.interface.js";

interface DeliveryStopRow {
  ref_no: string;
  delivery_request_ref_no: string;
  stop_type: DeliveryStopType;
  stop_sequence: number;
  contact_name: string | null;
  contact_phone: string | null;
  address_line: string;
  city: string | null;
  province: string | null;
  postal_code: string | null;
  country_code: string | null;
  latitude: string | null;
  longitude: string | null;
  special_instructions: string | null;
  is_active: boolean;
  created_on: Date;
  updated_on: Date;
}

export class PostgresDeliveryStopRepository
  implements DeliveryStopRepository
{
  constructor(private readonly db: Pool | PoolClient = database) {}

  private mapToEntity(row: DeliveryStopRow): DeliveryStop {
    return {
      refNo: row.ref_no,
      deliveryRequestRefNo: row.delivery_request_ref_no,
      stopType: row.stop_type,
      stopSequence: row.stop_sequence,
      contactName: row.contact_name,
      contactPhone: row.contact_phone,
      addressLine: row.address_line,
      city: row.city,
      province: row.province,
      postalCode: row.postal_code,
      countryCode: row.country_code,
      latitude: row.latitude === null ? null : Number(row.latitude),
      longitude: row.longitude === null ? null : Number(row.longitude),
      specialInstructions: row.special_instructions,
      isActive: row.is_active,
      createdOn: row.created_on,
      updatedOn: row.updated_on
    };
  }

  async findByRefNo(
    refNo: string
  ): Promise<DeliveryStop | null> {
    const result = await this.db.query<DeliveryStopRow>(
      `
        SELECT *
        FROM delivery_stops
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
  ): Promise<DeliveryStop[]> {
    const result = await this.db.query<DeliveryStopRow>(
      `
        SELECT *
        FROM delivery_stops
        WHERE delivery_request_ref_no = $1
        ORDER BY stop_sequence ASC
      `,
      [deliveryRequestRefNo]
    );

    return result.rows.map((row) => this.mapToEntity(row));
  }

  async create(
    deliveryStop: DeliveryStop
  ): Promise<DeliveryStop> {
    const result = await this.db.query<DeliveryStopRow>(
      `
        INSERT INTO delivery_stops (
          ref_no,
          delivery_request_ref_no,
          stop_type,
          stop_sequence,
          contact_name,
          contact_phone,
          address_line,
          city,
          province,
          postal_code,
          country_code,
          latitude,
          longitude,
          special_instructions,
          is_active
        )
        VALUES (
          $1, $2, $3, $4, $5,
          $6, $7, $8, $9, $10,
          $11, $12, $13, $14, $15
        )
        RETURNING *
      `,
      [
        deliveryStop.refNo,
        deliveryStop.deliveryRequestRefNo,
        deliveryStop.stopType,
        deliveryStop.stopSequence,
        deliveryStop.contactName,
        deliveryStop.contactPhone,
        deliveryStop.addressLine,
        deliveryStop.city,
        deliveryStop.province,
        deliveryStop.postalCode,
        deliveryStop.countryCode,
        deliveryStop.latitude,
        deliveryStop.longitude,
        deliveryStop.specialInstructions,
        deliveryStop.isActive
      ]
    );

    return this.mapToEntity(result.rows[0]);
  }

  async update(
    deliveryStop: DeliveryStop
  ): Promise<DeliveryStop | null> {
    const result = await this.db.query<DeliveryStopRow>(
      `
        UPDATE delivery_stops
        SET
          delivery_request_ref_no = $2,
          stop_type = $3,
          stop_sequence = $4,
          contact_name = $5,
          contact_phone = $6,
          address_line = $7,
          city = $8,
          province = $9,
          postal_code = $10,
          country_code = $11,
          latitude = $12,
          longitude = $13,
          special_instructions = $14,
          is_active = $15,
          updated_on = CURRENT_TIMESTAMP
        WHERE ref_no = $1
        RETURNING *
      `,
      [
        deliveryStop.refNo,
        deliveryStop.deliveryRequestRefNo,
        deliveryStop.stopType,
        deliveryStop.stopSequence,
        deliveryStop.contactName,
        deliveryStop.contactPhone,
        deliveryStop.addressLine,
        deliveryStop.city,
        deliveryStop.province,
        deliveryStop.postalCode,
        deliveryStop.countryCode,
        deliveryStop.latitude,
        deliveryStop.longitude,
        deliveryStop.specialInstructions,
        deliveryStop.isActive
      ]
    );

    if (result.rows.length === 0) {
      return null;
    }

    return this.mapToEntity(result.rows[0]);
  }
}
