
import { CourierConfiguration } from "../entities/courier-configuration.entity.js";
import { ShippingCancellationRequest } from "../models/shipping-cancellation-request.model.js";
import { ShippingCancellationResult } from "../models/shipping-cancellation-result.model.js";
import { ShippingQuotationRequest } from "../models/shipping-quotation-request.model.js";
import { ShippingQuotationResult } from "../models/shipping-quotation-result.model.js";
import { ShippingShipmentRequest } from "../models/shipping-shipment-request.model.js";
import { ShippingShipmentResult } from "../models/shipping-shipment-result.model.js";
import { ShippingTrackingRequest } from "../models/shipping-tracking-request.model.js";
import { ShippingTrackingResult } from "../models/shipping-tracking-result.model.js";

export interface CourierProvider {
  readonly providerCode: string;

  getQuotation(
    request: ShippingQuotationRequest,
    configuration: CourierConfiguration
  ): Promise<ShippingQuotationResult>;

  createShipment(
    request: ShippingShipmentRequest,
    configuration: CourierConfiguration
  ): Promise<ShippingShipmentResult>;

  trackShipment(
    request: ShippingTrackingRequest,
    configuration: CourierConfiguration
  ): Promise<ShippingTrackingResult>;


  cancelShipment(
    request: ShippingCancellationRequest,
    configuration: CourierConfiguration
  ): Promise<ShippingCancellationResult>;
}
