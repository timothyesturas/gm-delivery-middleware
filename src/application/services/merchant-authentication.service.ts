
import { timingSafeEqual } from "node:crypto";

import { MerchantApiClientRepository } from "../../domain/interfaces/merchant-api-client-repository.interface.js";
import { SecretResolver } from "../../domain/interfaces/secret-resolver.interface.js";

export class MerchantAuthenticationService {
  constructor(
    private readonly merchantApiClientRepository: MerchantApiClientRepository,
    private readonly secretResolver: SecretResolver
  ) {}

  async authenticate(
    clientId: string,
    clientSecret: string
  ): Promise<string | null> {
    if (!clientId || !clientSecret) {
      return null;
    }

    const apiClient =
      await this.merchantApiClientRepository.findActiveByClientId(
        clientId
      );

    if (!apiClient) {
      return null;
    }

    const storedSecret = await this.secretResolver.resolve(
      apiClient.clientSecretReference
    );

    const suppliedBuffer = Buffer.from(clientSecret, "utf8");
    const storedBuffer = Buffer.from(storedSecret, "utf8");

    if (suppliedBuffer.length !== storedBuffer.length) {
      return null;
    }

    if (!timingSafeEqual(suppliedBuffer, storedBuffer)) {
      return null;
    }

    return apiClient.merchantRefNo;
  }
}
