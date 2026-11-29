import { RequestHandler, Router } from "express";
import { DeliveryQuotationController } from "../controllers/delivery-quotation.controller.js";

export function createDeliveryQuotationRouter(
  controller: DeliveryQuotationController,
  authenticateMerchant: RequestHandler
): Router {
  const router = Router();

  router.post(
    "/:deliveryRequestRefNo",
    authenticateMerchant,
    controller.getByDeliveryRequest
  );

  return router;
}