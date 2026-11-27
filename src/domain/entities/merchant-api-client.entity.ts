export type MerchantApiClientEnvironment =
  | "DEVELOPMENT"
  | "PRODUCTION";

export interface MerchantApiClient {
  refNo: string;
  merchantRefNo: string;
  clientId: string;
  clientSecretReference: string;
  clientName: string;
  environment: MerchantApiClientEnvironment;
  isActive: boolean;
  createdOn: Date;
  updatedOn: Date;
}