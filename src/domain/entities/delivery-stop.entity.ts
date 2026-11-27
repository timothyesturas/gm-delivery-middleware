import { DeliveryStopType } from "../enums/delivery-stop-type.enum.js";

export interface DeliveryStop {
  refNo: string;
  deliveryRequestRefNo: string;
  stopType: DeliveryStopType;
  stopSequence: number;
  contactName: string | null;
  contactPhone: string | null;
  addressLine: string;
  city: string | null;
  province: string | null;
  postalCode: string | null;
  countryCode: string | null;
  latitude: number | null;
  longitude: number | null;
  specialInstructions: string | null;
  isActive: boolean;
  createdOn: Date;
  updatedOn: Date;
}