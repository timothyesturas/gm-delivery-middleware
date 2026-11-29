import { Router } from "express";
import { ShipmentCancellationController } from "../controllers/shipment-cancellation.controller.js";
import { createMerchantAuthenticationMiddleware } from "../middlewares/merchant-authentication.middleware.js";

export function createShipmentCancellationRouter(
  controller: ShipmentCancellationController,
  authenticateMerchant: ReturnType<
    typeof createMerchantAuthenticationMiddleware
  >
): Router {
  const router = Router();

  router.post(
    "/:shipmentRefNo/cancel",
    authenticateMerchant,
    controller.cancel
  );

  return router;
}