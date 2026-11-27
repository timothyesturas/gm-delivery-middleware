
import { Pool, PoolClient } from "pg";
import { database } from "../../../config/database.js";
import { DeliveryItem } from "../../../domain/entities/delivery-item.entity.js";
import { DeliveryItemRepository } from "../../../domain/interfaces/delivery-item-repository.interface.js";

interface DeliveryItemRow {
  ref_no: string;
  delivery_request_ref_no: string;
  external_product_ref_no: string | null;
  item_description: string;
  quantity: number;
  weight: string | null;
  length: string | null;
  width: string | null;
  height: string | null;
  declared_value: string | null;
  special_instructions: string | null;
  is_active: boolean;
  created_on: Date;
  updated_on: Date;
}

export class PostgresDeliveryItemRepository
  implements DeliveryItemRepository
{
  constructor(private readonly db: Pool  | PoolClient = database) {}

  private mapToEntity(row: DeliveryItemRow): DeliveryItem {
    return {
      refNo: row.ref_no,
      deliveryRequestRefNo: row.delivery_request_ref_no,
      externalProductRefNo: row.external_product_ref_no,
      itemDescription: row.item_description,
      quantity: row.quantity,
      weight: row.weight === null ? null : Number(row.weight),
      length: row.length === null ? null : Number(row.length),
      width: row.width === null ? null : Number(row.width),
      height: row.height === null ? null : Number(row.height),
      declaredValue:
        row.declared_value === null
          ? null
          : Number(row.declared_value),
      specialInstructions: row.special_instructions,
      isActive: row.is_active,
      createdOn: row.created_on,
      updatedOn: row.updated_on
    };
  }

  async findByRefNo(
    refNo: string
  ): Promise<DeliveryItem | null> {
    const result = await this.db.query<DeliveryItemRow>(
      `
        SELECT *
        FROM delivery_items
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
  ): Promise<DeliveryItem[]> {
    const result = await this.db.query<DeliveryItemRow>(
      `
        SELECT *
        FROM delivery_items
        WHERE delivery_request_ref_no = $1
        ORDER BY created_on ASC
      `,
      [deliveryRequestRefNo]
    );

    return result.rows.map((row) => this.mapToEntity(row));
  }

  async create(
    deliveryItem: DeliveryItem
  ): Promise<DeliveryItem> {
    const result = await this.db.query<DeliveryItemRow>(
      `
        INSERT INTO delivery_items (
          ref_no,
          delivery_request_ref_no,
          external_product_ref_no,
          item_description,
          quantity,
          weight,
          length,
          width,
          height,
          declared_value,
          special_instructions,
          is_active
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
        RETURNING *
      `,
      [
        deliveryItem.refNo,
        deliveryItem.deliveryRequestRefNo,
        deliveryItem.externalProductRefNo,
        deliveryItem.itemDescription,
        deliveryItem.quantity,
        deliveryItem.weight,
        deliveryItem.length,
        deliveryItem.width,
        deliveryItem.height,
        deliveryItem.declaredValue,
        deliveryItem.specialInstructions,
        deliveryItem.isActive
      ]
    );

    return this.mapToEntity(result.rows[0]);
  }

  async update(
    deliveryItem: DeliveryItem
  ): Promise<DeliveryItem | null> {
    const result = await this.db.query<DeliveryItemRow>(
      `
        UPDATE delivery_items
        SET
          delivery_request_ref_no = $2,
          external_product_ref_no = $3,
          item_description = $4,
          quantity = $5,
          weight = $6,
          length = $7,
          width = $8,
          height = $9,
          declared_value = $10,
          special_instructions = $11,
          is_active = $12,
          updated_on = CURRENT_TIMESTAMP
        WHERE ref_no = $1
        RETURNING *
      `,
      [
        deliveryItem.refNo,
        deliveryItem.deliveryRequestRefNo,
        deliveryItem.externalProductRefNo,
        deliveryItem.itemDescription,
        deliveryItem.quantity,
        deliveryItem.weight,
        deliveryItem.length,
        deliveryItem.width,
        deliveryItem.height,
        deliveryItem.declaredValue,
        deliveryItem.specialInstructions,
        deliveryItem.isActive
      ]
    );

    if (result.rows.length === 0) {
      return null;
    }

    return this.mapToEntity(result.rows[0]);
  }
}
