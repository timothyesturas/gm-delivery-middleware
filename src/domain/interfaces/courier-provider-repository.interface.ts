
import { CourierProvider } from "../entities/courier-provider.entity.js";

export interface CourierProviderRepository {
  findByRefNo(refNo: string): Promise<CourierProvider | null>;

  findByCode(code: string): Promise<CourierProvider | null>;

  findAll(): Promise<CourierProvider[]>;

  findAllActive(): Promise<CourierProvider[]>;

  create(courierProvider: CourierProvider): Promise<CourierProvider>;

  update(courierProvider: CourierProvider): Promise<CourierProvider | null>;
}
