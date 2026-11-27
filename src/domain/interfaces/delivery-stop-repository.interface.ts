
import { DeliveryStop } from "../entities/delivery-stop.entity.js";

export interface DeliveryStopRepository {
  findByRefNo(refNo: string): Promise<DeliveryStop | null>;

  findAllByDeliveryRequestRefNo(
    deliveryRequestRefNo: string
  ): Promise<DeliveryStop[]>;

  create(deliveryStop: DeliveryStop): Promise<DeliveryStop>;

  update(deliveryStop: DeliveryStop): Promise<DeliveryStop | null>;
}
