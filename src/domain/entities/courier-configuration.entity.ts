export interface CourierConfiguration {
  refNo: string;
  courierProviderRefNo: string;
  accountName: string;
  environment: "DEVELOPMENT" | "STAGING" | "PRODUCTION";
  baseUrl: string;
  credentialReference: string | null;
  webhookSecretReference?: string | null;
  isActive: boolean;
  createdOn: Date;
  updatedOn: Date;
}
