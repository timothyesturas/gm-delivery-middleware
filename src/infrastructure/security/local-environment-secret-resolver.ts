
import { SecretResolver } from "../../domain/interfaces/secret-resolver.interface.js";

export class LocalEnvironmentSecretResolver
  implements SecretResolver
{
  async resolve(secretReference: string): Promise<string> {
    if (!/^[A-Z][A-Z0-9_]*$/.test(secretReference)) {
      throw new Error("Invalid local secret reference.");
    }

    const secret = process.env[secretReference];

    if (!secret) {
      throw new Error(
        `Secret environment variable ${secretReference} is not configured.`
      );
    }

    return secret;
  }
}
