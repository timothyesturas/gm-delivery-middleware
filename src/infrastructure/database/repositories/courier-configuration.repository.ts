
import { Pool } from "pg";
import { database } from "../../../config/database.js";
import { CourierConfiguration } from "../../../domain/entities/courier-configuration.entity.js";
import { CourierConfigurationRepository } from "../../../domain/interfaces/courier-configuration-repository.interface.js";

interface CourierConfigurationRow {
  ref_no: string;
  courier_provider_ref_no: string;
  account_name: string;
  environment: "DEVELOPMENT" | "STAGING" | "PRODUCTION";
  base_url: string;
  credential_reference: string | null;
  webhook_secret_reference: string | null;
  is_active: boolean;
  created_on: Date;
  updated_on: Date;
}

export class PostgresCourierConfigurationRepository
  implements CourierConfigurationRepository
{
  constructor(private readonly db: Pool = database) {}

  private mapToEntity(row: CourierConfigurationRow): CourierConfiguration {
    return {
      refNo: row.ref_no,
      courierProviderRefNo: row.courier_provider_ref_no,
      accountName: row.account_name,
      environment: row.environment,
      baseUrl: row.base_url,
      credentialReference: row.credential_reference,
      webhookSecretReference: row.webhook_secret_reference,
      isActive: row.is_active,
      createdOn: row.created_on,
      updatedOn: row.updated_on
    };
  }

  async findByRefNo(refNo: string): Promise<CourierConfiguration | null> {
    const result = await this.db.query<CourierConfigurationRow>(
      `SELECT * FROM courier_configurations WHERE ref_no = $1 LIMIT 1`,
      [refNo]
    );

    return result.rows[0] ? this.mapToEntity(result.rows[0]) : null;
  }

  async findAll(): Promise<CourierConfiguration[]> {
    const result = await this.db.query<CourierConfigurationRow>(
      `SELECT * FROM courier_configurations ORDER BY created_on DESC`
    );

    return result.rows.map((row) => this.mapToEntity(row));
  }

  async findAllActive(): Promise<CourierConfiguration[]> {
    const result = await this.db.query<CourierConfigurationRow>(
      `SELECT * FROM courier_configurations
       WHERE is_active = TRUE
       ORDER BY created_on DESC`
    );

    return result.rows.map((row) => this.mapToEntity(row));
  }

  async findAllByCourierProviderRefNo(
    courierProviderRefNo: string
  ): Promise<CourierConfiguration[]> {
    const result = await this.db.query<CourierConfigurationRow>(
      `SELECT * FROM courier_configurations
       WHERE courier_provider_ref_no = $1
       ORDER BY created_on DESC`,
      [courierProviderRefNo]
    );

    return result.rows.map((row) => this.mapToEntity(row));
  }

  async create(
    courierConfiguration: CourierConfiguration
  ): Promise<CourierConfiguration> {
    const result = await this.db.query<CourierConfigurationRow>(
      `INSERT INTO courier_configurations (
        ref_no, courier_provider_ref_no, account_name,
        environment, base_url, credential_reference,
        webhook_secret_reference, is_active
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
      RETURNING *`,
      [
        courierConfiguration.refNo,
        courierConfiguration.courierProviderRefNo,
        courierConfiguration.accountName,
        courierConfiguration.environment,
        courierConfiguration.baseUrl,
        courierConfiguration.credentialReference,
        courierConfiguration.webhookSecretReference ?? null,
        courierConfiguration.isActive
      ]
    );

    return this.mapToEntity(result.rows[0]);
  }

  async update(
    courierConfiguration: CourierConfiguration
  ): Promise<CourierConfiguration | null> {
    const result = await this.db.query<CourierConfigurationRow>(
      `UPDATE courier_configurations
       SET
         courier_provider_ref_no = $2,
         account_name = $3,
         environment = $4,
         base_url = $5,
         credential_reference = $6,
         webhook_secret_reference = $7,
         is_active = $8,
         updated_on = CURRENT_TIMESTAMP
       WHERE ref_no = $1
       RETURNING *`,
      [
        courierConfiguration.refNo,
        courierConfiguration.courierProviderRefNo,
        courierConfiguration.accountName,
        courierConfiguration.environment,
        courierConfiguration.baseUrl,
        courierConfiguration.credentialReference,
        courierConfiguration.webhookSecretReference ?? null,
        courierConfiguration.isActive
      ]
    );

    return result.rows[0] ? this.mapToEntity(result.rows[0]) : null;
  }
}
