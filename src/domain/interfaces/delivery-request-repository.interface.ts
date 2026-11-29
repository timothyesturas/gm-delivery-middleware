
import { DeliveryRequest } from "../entities/delivery-request.entity.js";

export interface DeliveryRequestRepository {
  findByRefNo(refNo: string): Promise<DeliveryRequest | null>;

  findByRefNoForUpdate(
    refNo: string
  ): Promise<DeliveryRequest | null>;
  
  findByMerchantOrderRefNo(
    merchantRefNo: string,
    merchantOrderRefNo: string
  ): Promise<DeliveryRequest | null>;

  findAllByMerchantRefNo(
    merchantRefNo: string
  ): Promise<DeliveryRequest[]>;

  create(deliveryRequest: DeliveryRequest): Promise<DeliveryRequest>;

  update(deliveryRequest: DeliveryRequest): Promise<DeliveryRequest | null>;
}
