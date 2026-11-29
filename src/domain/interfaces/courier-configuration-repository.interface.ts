
import { CourierConfiguration } from "../entities/courier-configuration.entity.js";

export interface CourierConfigurationRepository {
  findByRefNo(refNo: string): Promise<CourierConfiguration | null>;

  findAll(): Promise<CourierConfiguration[]>;

  findAllActive(): Promise<CourierConfiguration[]>;

  findAllByCourierProviderRefNo(
    courierProviderRefNo: string
  ): Promise<CourierConfiguration[]>;

  create(
    courierConfiguration: CourierConfiguration
  ): Promise<CourierConfiguration>;

  update(
    courierConfiguration: CourierConfiguration
  ): Promise<CourierConfiguration | null>;
}
