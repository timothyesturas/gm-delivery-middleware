
import { Pool } from "pg";
import { database } from "../../../config/database.js";
import { MerchantApiClient } from "../../../domain/entities/merchant-api-client.entity.js";
import { MerchantApiClientRepository } from "../../../domain/interfaces/merchant-api-client-repository.interface.js";

interface MerchantApiClientRow {
  ref_no: string;
  merchant_ref_no: string;
  client_id: string;
  client_secret_reference: string;
  client_name: string;
  environment: "DEVELOPMENT" | "PRODUCTION";
  is_active: boolean;
  created_on: Date;
  updated_on: Date;
}

export class PostgresMerchantApiClientRepository implements MerchantApiClientRepository {
  
  constructor(private readonly db: Pool = database) { }

  private mapToEntity(row: MerchantApiClientRow): MerchantApiClient {
    return {
      refNo: row.ref_no,
      merchantRefNo: row.merchant_ref_no,
      clientId: row.client_id,
      clientSecretReference: row.client_secret_reference,
      clientName: row.client_name,
      environment: row.environment,
      isActive: row.is_active,
      createdOn: row.created_on,
      updatedOn: row.updated_on
    };
  }

  async findByRefNo(
    refNo: string
  ): Promise<MerchantApiClient | null> {
    const result = await this.db.query<MerchantApiClientRow>(
      `
        SELECT *
        FROM merchant_api_clients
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

  async findByClientId(
    clientId: string
  ): Promise<MerchantApiClient | null> {
    const result = await this.db.query<MerchantApiClientRow>(
      `
      SELECT
        ref_no,
        merchant_ref_no,
        client_id,
        client_secret_reference,
        client_name,
        environment,
        is_active,
        created_on,
        updated_on
      FROM merchant_api_clients
      WHERE client_id = $1
      LIMIT 1
    `,
      [clientId]
    );

    const row = result.rows[0];

    if (!row) {
      return null;
    }

    return this.mapToEntity(row);
  }

  async findAllByMerchantRefNo(
    merchantRefNo: string
  ): Promise<MerchantApiClient[]> {
    const result = await this.db.query<MerchantApiClientRow>(
      `
        SELECT *
        FROM merchant_api_clients
        WHERE merchant_ref_no = $1
        ORDER BY created_on DESC
      `,
      [merchantRefNo]
    );

    return result.rows.map((row) => this.mapToEntity(row));
  }

  async create(
    merchantApiClient: MerchantApiClient
  ): Promise<MerchantApiClient> {
    const result = await this.db.query<MerchantApiClientRow>(
      `
        INSERT INTO merchant_api_clients (
          ref_no,
          merchant_ref_no,
          client_id,
          client_secret_reference,
          client_name,
          environment,
          is_active
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7)
        RETURNING *
      `,
      [
        merchantApiClient.refNo,
        merchantApiClient.merchantRefNo,
        merchantApiClient.clientId,
        merchantApiClient.clientSecretReference,
        merchantApiClient.clientName,
        merchantApiClient.environment,
        merchantApiClient.isActive
      ]
    );

    return this.mapToEntity(result.rows[0]);
  }

  async update(
    merchantApiClient: MerchantApiClient
  ): Promise<MerchantApiClient | null> {
    const result = await this.db.query<MerchantApiClientRow>(
      `
        UPDATE merchant_api_clients
        SET
          merchant_ref_no = $2,
          client_id = $3,
          client_secret_reference = $4,
          client_name = $5,
          environment = $6,
          is_active = $7,
          updated_on = CURRENT_TIMESTAMP
        WHERE ref_no = $1
        RETURNING *
      `,
      [
        merchantApiClient.refNo,
        merchantApiClient.merchantRefNo,
        merchantApiClient.clientId,
        merchantApiClient.clientSecretReference,
        merchantApiClient.clientName,
        merchantApiClient.environment,
        merchantApiClient.isActive
      ]
    );

    if (result.rows.length === 0) {
      return null;
    }

    return this.mapToEntity(result.rows[0]);
  }

  async findActiveByClientId(
    clientId: string
  ): Promise<MerchantApiClient | null> {
    const result = await this.db.query<MerchantApiClientRow>(
      `
      SELECT
        mac.ref_no,
        mac.merchant_ref_no,
        mac.client_id,
        mac.client_secret_reference,
        mac.client_name,
        mac.environment,
        mac.is_active,
        mac.created_on,
        mac.updated_on
      FROM merchant_api_clients mac
      INNER JOIN merchants m
        ON m.ref_no = mac.merchant_ref_no
      WHERE mac.client_id = $1
        AND mac.is_active = TRUE
        AND m.is_active = TRUE
      LIMIT 1
    `,
      [clientId]
    );

    const row = result.rows[0];

    if (!row) {
      return null;
    }

    return this.mapToEntity(row);
  }
}
