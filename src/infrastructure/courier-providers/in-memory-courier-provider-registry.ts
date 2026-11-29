
import { CourierProvider } from "../../domain/interfaces/courier-provider.interface.js";
import { CourierProviderRegistry } from "../../application/interfaces/courier-provider-registry.interface.js";

export class InMemoryCourierProviderRegistry
  implements CourierProviderRegistry
{
  private readonly providers: Map<string, CourierProvider>;

  constructor(providers: CourierProvider[]) {
    this.providers = new Map();

    for (const provider of providers) {
      if (this.providers.has(provider.providerCode)) {
        throw new Error(
          `Duplicate courier provider registration: ${provider.providerCode}`
        );
      }

      this.providers.set(provider.providerCode, provider);
    }
  }

  getProvider(providerCode: string): CourierProvider | null {
    return this.providers.get(providerCode) ?? null;
  }
}
