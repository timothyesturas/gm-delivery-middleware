
import { DeliveryRequestStatusHistory } from "../entities/delivery-request-status-history.entity.js";

export interface DeliveryRequestStatusHistoryRepository {
  findByRefNo(
    refNo: string
  ): Promise<DeliveryRequestStatusHistory | null>;

  findAllByDeliveryRequestRefNo(
    deliveryRequestRefNo: string
  ): Promise<DeliveryRequestStatusHistory[]>;

  create(
    history: DeliveryRequestStatusHistory
  ): Promise<DeliveryRequestStatusHistory>;
}
