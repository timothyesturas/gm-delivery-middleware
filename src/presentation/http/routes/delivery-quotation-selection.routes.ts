
import { Router, RequestHandler } from "express";
import { DeliveryQuotationSelectionController } from "../controllers/delivery-quotation-selection.controller.js";

export function createDeliveryQuotationSelectionRouter(
  controller: DeliveryQuotationSelectionController,
  authenticateMerchant: RequestHandler
): Router {
  const router = Router();

  router.post(
    "/:deliveryRequestRefNo/quotations/:deliveryQuotationRefNo/select",
    authenticateMerchant,
    controller.select
  );

  return router;
}
