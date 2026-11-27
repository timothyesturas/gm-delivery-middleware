
export interface CourierProvider {
  refNo: string;

  code: string;
  name: string;
  description: string | null;

  isActive: boolean;

  createdOn: Date;
  updatedOn: Date;
}
