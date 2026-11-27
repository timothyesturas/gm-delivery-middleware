export interface Merchant {
  refNo: string;
  code: string;
  name: string;
  legalName: string | null;
  description: string | null;
  email: string | null;
  phone: string | null;
  websiteUrl: string | null;
  isActive: boolean;
  createdOn: Date;
  updatedOn: Date;
}