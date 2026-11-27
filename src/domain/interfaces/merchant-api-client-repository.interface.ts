
import { MerchantApiClient } from "../entities/merchant-api-client.entity.js";

export interface MerchantApiClientRepository {
  findByRefNo(refNo: string): Promise<MerchantApiClient | null>;

  findByClientId(
    clientId: string
  ): Promise<MerchantApiClient | null>;

  findAllByMerchantRefNo(
    merchantRefNo: string
  ): Promise<MerchantApiClient[]>;

  create(
    merchantApiClient: MerchantApiClient
  ): Promise<MerchantApiClient>;

  update(
    merchantApiClient: MerchantApiClient
  ): Promise<MerchantApiClient | null>;

  findActiveByClientId(
    clientId: string
  ): Promise<MerchantApiClient | null>;
}
