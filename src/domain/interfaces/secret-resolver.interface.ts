export interface SecretResolver {
  resolve(secretReference: string): Promise<string>;
}