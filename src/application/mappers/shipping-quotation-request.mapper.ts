
import { DeliveryRequest } from "../../domain/entities/delivery-request.entity.js";
import { DeliveryStop } from "../../domain/entities/delivery-stop.entity.js";
import { DeliveryItem } from "../../domain/entities/delivery-item.entity.js";

import { ShippingQuotationRequest } from "../../domain/models/shipping-quotation-request.model.js";

export function mapToShippingQuotationRequest(
  deliveryRequest: DeliveryRequest,
  stops: DeliveryStop[],
  items: DeliveryItem[]
): ShippingQuotationRequest {
  return {
    deliveryRequestRefNo: deliveryRequest.refNo,
    specialInstructions: deliveryRequest.specialInstructions,

    stops: [...stops]
      .sort((a, b) => a.stopSequence - b.stopSequence)
      .map((stop) => ({
        stopType: stop.stopType,
        stopSequence: stop.stopSequence,
        addressLine: stop.addressLine,
        city: stop.city,
        province: stop.province,
        postalCode: stop.postalCode,
        countryCode: stop.countryCode,
        latitude: stop.latitude,
        longitude: stop.longitude
      })),

    items: items.map((item) => ({
      itemDescription: item.itemDescription,
      quantity: item.quantity,
      weight: item.weight,
      length: item.length,
      width: item.width,
      height: item.height,
      declaredValue: item.declaredValue
    }))
  };
}
