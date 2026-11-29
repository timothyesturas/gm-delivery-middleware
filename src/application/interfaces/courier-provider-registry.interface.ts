
import { CourierProvider } from "../../domain/interfaces/courier-provider.interface.js";

export interface CourierProviderRegistry {
  getProvider(providerCode: string): CourierProvider | null;
}
