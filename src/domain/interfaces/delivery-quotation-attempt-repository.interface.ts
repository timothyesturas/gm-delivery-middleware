
import { DeliveryQuotationAttempt } from "../entities/delivery-quotation-attempt.entity.js";

export interface DeliveryQuotationAttemptRepository {
  findByRefNo(
    refNo: string
  ): Promise<DeliveryQuotationAttempt | null>;

  findAllByDeliveryRequestRefNo(
    deliveryRequestRefNo: string
  ): Promise<DeliveryQuotationAttempt[]>;

  findAllByCourierConfigurationRefNo(
    courierConfigurationRefNo: string
  ): Promise<DeliveryQuotationAttempt[]>;

  create(
    attempt: DeliveryQuotationAttempt
  ): Promise<DeliveryQuotationAttempt>;

  update(
    attempt: DeliveryQuotationAttempt
  ): Promise<DeliveryQuotationAttempt | null>;
}
