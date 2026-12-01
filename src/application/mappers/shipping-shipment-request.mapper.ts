import { DeliveryRequest } from "../../domain/entities/delivery-request.entity.js";
import { DeliveryStop } from "../../domain/entities/delivery-stop.entity.js";
import { DeliveryItem } from "../../domain/entities/delivery-item.entity.js";
import { DeliveryQuotation } from "../../domain/entities/delivery-quotation.entity.js";
import { ShippingShipmentRequest } from "../../domain/models/shipping-shipment-request.model.js";

export class ShippingShipmentRequestMapper {
  toModel(
    deliveryRequest: DeliveryRequest,
    stops: readonly DeliveryStop[],
    items: readonly DeliveryItem[],
    quotation: DeliveryQuotation,
    providerQuotationData: unknown
  ): ShippingShipmentRequest {
    return {
      deliveryRequestRefNo: deliveryRequest.refNo,
      deliveryQuotationRefNo: quotation.refNo,
      serviceCode: quotation.serviceCode,
      serviceName: quotation.serviceName,
      externalServiceCode: quotation.externalServiceCode,
      specialInstructions: deliveryRequest.specialInstructions,
      providerQuotationData,
      stops: [...stops]
        .filter((stop) => stop.isActive)
        .sort((a, b) => a.stopSequence - b.stopSequence)
        .map((stop) => ({
          stopType: stop.stopType,
          stopSequence: stop.stopSequence,
          contactName: stop.contactName,
          contactPhone: stop.contactPhone,
          addressLine: stop.addressLine,
          city: stop.city,
          province: stop.province,
          postalCode: stop.postalCode,
          countryCode: stop.countryCode,
          latitude: stop.latitude,
          longitude: stop.longitude,
          specialInstructions: stop.specialInstructions
        })),

      items: items
        .filter((item) => item.isActive)
        .map((item) => ({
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
}