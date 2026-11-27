export interface DeliveryItem {
  refNo: string;
  deliveryRequestRefNo: string;
  externalProductRefNo: string | null;
  itemDescription: string;
  quantity: number;
  weight: number | null;
  length: number | null;
  width: number | null;
  height: number | null;
  declaredValue: number | null;
  specialInstructions: string | null;
  isActive: boolean;
  createdOn: Date;
  updatedOn: Date;
}