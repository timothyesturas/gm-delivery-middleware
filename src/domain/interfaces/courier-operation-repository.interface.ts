import { CourierOperation } from "../entities/courier-operation.entity.js";
import { CourierOperationType } from "../enums/courier-operation-type.enum.js";

export interface CourierOperationRepository {
  findByRefNo(refNo: string): Promise<CourierOperation | null>;

  findByShipmentAndType(
    shipmentRefNo: string,
    operationType: CourierOperationType
  ): Promise<CourierOperation | null>;

  create(operation: CourierOperation): Promise<CourierOperation>;

  update(operation: CourierOperation): Promise<CourierOperation | null>;

  recoverInterrupted(staleBefore: Date): Promise<number>;
}