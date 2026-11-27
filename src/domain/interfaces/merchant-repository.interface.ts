
import { Merchant } from "../entities/merchant.entity.js";

export interface MerchantRepository {
  findByRefNo(refNo: string): Promise<Merchant | null>;

  findByCode(code: string): Promise<Merchant | null>;

  findAll(): Promise<Merchant[]>;

  create(merchant: Merchant): Promise<Merchant>;

  update(merchant: Merchant): Promise<Merchant | null>;
}
