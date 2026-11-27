
import { DeliveryQuotationStatusHistory } from "../entities/delivery-quotation-status-history.entity.js";

export interface DeliveryQuotationStatusHistoryRepository {
  findByRefNo(
    refNo: string
  ): Promise<DeliveryQuotationStatusHistory | null>;

  findAllByDeliveryQuotationRefNo(
    deliveryQuotationRefNo: string
  ): Promise<DeliveryQuotationStatusHistory[]>;

  create(
    history: DeliveryQuotationStatusHistory
  ): Promise<DeliveryQuotationStatusHistory>;
}
