
import { Pool } from "pg";
import { database } from "../../../config/database.js";
import { Merchant } from "../../../domain/entities/merchant.entity.js";
import { MerchantRepository } from "../../../domain/interfaces/merchant-repository.interface.js";

interface MerchantRow {
  ref_no: string;
  code: string;
  name: string;
  legal_name: string | null;
  description: string | null;
  email: string | null;
  phone: string | null;
  website_url: string | null;
  is_active: boolean;
  created_on: Date;
  updated_on: Date;
}

export class PostgresMerchantRepository implements MerchantRepository {
  constructor(private readonly db: Pool = database) {}

  private mapToEntity(row: MerchantRow): Merchant {
    return {
      refNo: row.ref_no,
      code: row.code,
      name: row.name,
      legalName: row.legal_name,
      description: row.description,
      email: row.email,
      phone: row.phone,
      websiteUrl: row.website_url,
      isActive: row.is_active,
      createdOn: row.created_on,
      updatedOn: row.updated_on
    };
  }

  async findByRefNo(refNo: string): Promise<Merchant | null> {
    const result = await this.db.query<MerchantRow>(
      `
        SELECT *
        FROM merchants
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

  async findByCode(code: string): Promise<Merchant | null> {
    const result = await this.db.query<MerchantRow>(
      `
        SELECT *
        FROM merchants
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

  async findAll(): Promise<Merchant[]> {
    const result = await this.db.query<MerchantRow>(
      `
        SELECT *
        FROM merchants
        ORDER BY created_on DESC
      `
    );

    return result.rows.map((row) => this.mapToEntity(row));
  }

  async create(merchant: Merchant): Promise<Merchant> {
    const result = await this.db.query<MerchantRow>(
      `
        INSERT INTO merchants (
          ref_no,
          code,
          name,
          legal_name,
          description,
          email,
          phone,
          website_url,
          is_active
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
        RETURNING *
      `,
      [
        merchant.refNo,
        merchant.code,
        merchant.name,
        merchant.legalName,
        merchant.description,
        merchant.email,
        merchant.phone,
        merchant.websiteUrl,
        merchant.isActive
      ]
    );

    return this.mapToEntity(result.rows[0]);
  }

  async update(merchant: Merchant): Promise<Merchant | null> {
    const result = await this.db.query<MerchantRow>(
      `
        UPDATE merchants
        SET
          code = $2,
          name = $3,
          legal_name = $4,
          description = $5,
          email = $6,
          phone = $7,
          website_url = $8,
          is_active = $9,
          updated_on = CURRENT_TIMESTAMP
        WHERE ref_no = $1
        RETURNING *
      `,
      [
        merchant.refNo,
        merchant.code,
        merchant.name,
        merchant.legalName,
        merchant.description,
        merchant.email,
        merchant.phone,
        merchant.websiteUrl,
        merchant.isActive
      ]
    );

    if (result.rows.length === 0) {
      return null;
    }

    return this.mapToEntity(result.rows[0]);
  }
}
