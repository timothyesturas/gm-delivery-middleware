
import { Pool } from "pg";
import { database } from "../../../config/database.js";
import { CourierProvider } from "../../../domain/entities/courier-provider.entity.js";
import { CourierProviderRepository } from "../../../domain/interfaces/courier-provider-repository.interface.js";

interface CourierProviderRow {
  ref_no: string;
  code: string;
  name: string;
  description: string | null;
  is_active: boolean;
  created_on: Date;
  updated_on: Date;
}

export class PostgresCourierProviderRepository
  implements CourierProviderRepository {
  constructor(private readonly db: Pool = database) { }

  private mapToEntity(row: CourierProviderRow): CourierProvider {
    return {
      refNo: row.ref_no,
      code: row.code,
      name: row.name,
      description: row.description,
      isActive: row.is_active,
      createdOn: row.created_on,
      updatedOn: row.updated_on
    };
  }

  async findByRefNo(
    refNo: string
  ): Promise<CourierProvider | null> {
    const result = await this.db.query<CourierProviderRow>(
      `
        SELECT *
        FROM courier_providers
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

  async findByCode(
    code: string
  ): Promise<CourierProvider | null> {
    const result = await this.db.query<CourierProviderRow>(
      `
        SELECT *
        FROM courier_providers
        WHERE code = $1
        LIMIT 1
      `,
      [code]
    );

    if (result.rows.length === 0) {
      return null;
    }

    return this.mapToEntity(result.rows[0]);
  }

  async findAll(): Promise<CourierProvider[]> {
    const result = await this.db.query<CourierProviderRow>(
      `
        SELECT *
        FROM courier_providers
        ORDER BY created_on DESC
      `
    );

    return result.rows.map((row) => this.mapToEntity(row));
  }

  async findAllActive(): Promise<CourierProvider[]> {
    const result = await this.db.query<CourierProviderRow>(
      `
      SELECT *
      FROM courier_providers
      WHERE is_active = TRUE
      ORDER BY created_on DESC
    `
    );

    return result.rows.map((row) => this.mapToEntity(row));
  }

  async create(
    courierProvider: CourierProvider
  ): Promise<CourierProvider> {
    const result = await this.db.query<CourierProviderRow>(
      `
        INSERT INTO courier_providers (
          ref_no,
          code,
          name,
          description,
          is_active
        )
        VALUES ($1, $2, $3, $4, $5)
        RETURNING *
      `,
      [
        courierProvider.refNo,
        courierProvider.code,
        courierProvider.name,
        courierProvider.description,
        courierProvider.isActive
      ]
    );

    return this.mapToEntity(result.rows[0]);
  }

  async update(
    courierProvider: CourierProvider
  ): Promise<CourierProvider | null> {
    const result = await this.db.query<CourierProviderRow>(
      `
        UPDATE courier_providers
        SET
          code = $2,
          name = $3,
          description = $4,
          is_active = $5,
          updated_on = CURRENT_TIMESTAMP
        WHERE ref_no = $1
        RETURNING *
      `,
      [
        courierProvider.refNo,
        courierProvider.code,
        courierProvider.name,
        courierProvider.description,
        courierProvider.isActive
      ]
    );

    if (result.rows.length === 0) {
      return null;
    }

    return this.mapToEntity(result.rows[0]);
  }
}
