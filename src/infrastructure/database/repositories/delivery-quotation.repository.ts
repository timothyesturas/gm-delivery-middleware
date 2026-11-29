import { Pool, PoolClient } from "pg";
import { database } from "../../../config/database.js";
import { DeliveryQuotation } from "../../../domain/entities/delivery-quotation.entity.js";
import { QuotationStatus } from "../../../domain/enums/quotation-status.enum.js";
import { ServiceCategory } from "../../../domain/enums/service-category.enum.js";
import { DeliveryQuotationRepository } from "../../../domain/interfaces/delivery-quotation-repository.interface.js";

interface DeliveryQuotationRow {
  ref_no: string;
  delivery_request_ref_no: string;
  quotation_attempt_ref_no: string;
  courier_configuration_ref_no: string;
  service_code: ServiceCategory;
  service_name: string;
  external_service_code: string | null;
  external_ref_no: string | null;
  quoted_amount: string;
  currency_code: string;
  estimated_pickup_on: Date | null;
  estimated_delivery_on: Date | null;
  current_status: QuotationStatus;
  valid_until: Date | null;
  is_active: boolean;
  created_on: Date;
  updated_on: Date;
}

export class PostgresDeliveryQuotationRepository
  implements DeliveryQuotationRepository
{
  constructor(private readonly db: Pool | PoolClient = database) {}

  private mapToEntity(row: DeliveryQuotationRow): DeliveryQuotation {
    return {
      refNo: row.ref_no,
      deliveryRequestRefNo: row.delivery_request_ref_no,
      quotationAttemptRefNo: row.quotation_attempt_ref_no,
      courierConfigurationRefNo: row.courier_configuration_ref_no,
      serviceCode: row.service_code,
      serviceName: row.service_name,
      externalServiceCode: row.external_service_code,
      externalRefNo: row.external_ref_no,
      quotedAmount: Number(row.quoted_amount),
      currencyCode: row.currency_code,
      estimatedPickupOn: row.estimated_pickup_on,
      estimatedDeliveryOn: row.estimated_delivery_on,
      currentStatus: row.current_status,
      validUntil: row.valid_until,
      isActive: row.is_active,
      createdOn: row.created_on,
      updatedOn: row.updated_on
    };
  }

  async findByRefNo(
    refNo: string
  ): Promise<DeliveryQuotation | null> {
    const result = await this.db.query<DeliveryQuotationRow>(
      `
        SELECT *
        FROM delivery_quotations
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
  ): Promise<DeliveryQuotation[]> {
    const result = await this.db.query<DeliveryQuotationRow>(
      `
        SELECT *
        FROM delivery_quotations
        WHERE delivery_request_ref_no = $1
        ORDER BY quoted_amount ASC, created_on ASC
      `,
      [deliveryRequestRefNo]
    );

    return result.rows.map((row) => this.mapToEntity(row));
  }

  async findAllByQuotationAttemptRefNo(
    quotationAttemptRefNo: string
  ): Promise<DeliveryQuotation[]> {
    const result = await this.db.query<DeliveryQuotationRow>(
      `
        SELECT *
        FROM delivery_quotations
        WHERE quotation_attempt_ref_no = $1
        ORDER BY quoted_amount ASC
      `,
      [quotationAttemptRefNo]
    );

    return result.rows.map((row) => this.mapToEntity(row));
  }

  async findAllByServiceCode(
    deliveryRequestRefNo: string,
    serviceCode: string
  ): Promise<DeliveryQuotation[]> {
    const result = await this.db.query<DeliveryQuotationRow>(
      `
        SELECT *
        FROM delivery_quotations
        WHERE delivery_request_ref_no = $1
          AND service_code = $2
        ORDER BY quoted_amount ASC
      `,
      [deliveryRequestRefNo, serviceCode]
    );

    return result.rows.map((row) => this.mapToEntity(row));
  }

  async create(
    quotation: DeliveryQuotation
  ): Promise<DeliveryQuotation> {
    const result = await this.db.query<DeliveryQuotationRow>(
      `
        INSERT INTO delivery_quotations (
          ref_no,
          delivery_request_ref_no,
          quotation_attempt_ref_no,
          courier_configuration_ref_no,
          service_code,
          service_name,
          external_service_code,
          external_ref_no,
          quoted_amount,
          currency_code,
          estimated_pickup_on,
          estimated_delivery_on,
          current_status,
          valid_until,
          is_active
        )
        VALUES (
          $1, $2, $3, $4, $5, $6, $7, $8, $9, $10,
          $11, $12, $13, $14, $15
        )
        RETURNING *
      `,
      [
        quotation.refNo,
        quotation.deliveryRequestRefNo,
        quotation.quotationAttemptRefNo,
        quotation.courierConfigurationRefNo,
        quotation.serviceCode,
        quotation.serviceName,
        quotation.externalServiceCode,
        quotation.externalRefNo,
        quotation.quotedAmount,
        quotation.currencyCode,
        quotation.estimatedPickupOn,
        quotation.estimatedDeliveryOn,
        quotation.currentStatus,
        quotation.validUntil,
        quotation.isActive
      ]
    );

    return this.mapToEntity(result.rows[0]);
  }

  async update(
    quotation: DeliveryQuotation
  ): Promise<DeliveryQuotation | null> {
    const result = await this.db.query<DeliveryQuotationRow>(
      `
        UPDATE delivery_quotations
        SET
          delivery_request_ref_no = $2,
          quotation_attempt_ref_no = $3,
          courier_configuration_ref_no = $4,
          service_code = $5,
          service_name = $6,
          external_service_code = $7,
          external_ref_no = $8,
          quoted_amount = $9,
          currency_code = $10,
          estimated_pickup_on = $11,
          estimated_delivery_on = $12,
          current_status = $13,
          valid_until = $14,
          is_active = $15,
          updated_on = CURRENT_TIMESTAMP
        WHERE ref_no = $1
        RETURNING *
      `,
      [
        quotation.refNo,
        quotation.deliveryRequestRefNo,
        quotation.quotationAttemptRefNo,
        quotation.courierConfigurationRefNo,
        quotation.serviceCode,
        quotation.serviceName,
        quotation.externalServiceCode,
        quotation.externalRefNo,
        quotation.quotedAmount,
        quotation.currencyCode,
        quotation.estimatedPickupOn,
        quotation.estimatedDeliveryOn,
        quotation.currentStatus,
        quotation.validUntil,
        quotation.isActive
      ]
    );

    if (result.rows.length === 0) {
      return null;
    }

    return this.mapToEntity(result.rows[0]);
  }
}
