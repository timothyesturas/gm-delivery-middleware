
import { DeliveryItem } from "../entities/delivery-item.entity.js";

export interface DeliveryItemRepository {
  findByRefNo(refNo: string): Promise<DeliveryItem | null>;

  findAllByDeliveryRequestRefNo(
    deliveryRequestRefNo: string
  ): Promise<DeliveryItem[]>;

  create(deliveryItem: DeliveryItem): Promise<DeliveryItem>;

  update(deliveryItem: DeliveryItem): Promise<DeliveryItem | null>;
}
