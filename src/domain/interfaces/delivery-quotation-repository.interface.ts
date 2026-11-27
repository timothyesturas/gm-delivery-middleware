
import { DeliveryQuotation } from "../entities/delivery-quotation.entity.js";

export interface DeliveryQuotationRepository {
  findByRefNo(
    refNo: string
  ): Promise<DeliveryQuotation | null>;

  findAllByDeliveryRequestRefNo(
    deliveryRequestRefNo: string
  ): Promise<DeliveryQuotation[]>;

  findAllByQuotationAttemptRefNo(
    quotationAttemptRefNo: string
  ): Promise<DeliveryQuotation[]>;

  findAllByServiceCode(
    deliveryRequestRefNo: string,
    serviceCode: string
  ): Promise<DeliveryQuotation[]>;

  create(
    quotation: DeliveryQuotation
  ): Promise<DeliveryQuotation>;

  update(
    quotation: DeliveryQuotation
  ): Promise<DeliveryQuotation | null>;
}
