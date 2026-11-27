
export interface ReferenceNumberGenerator {
  generate(prefix: string): Promise<string>;
}
