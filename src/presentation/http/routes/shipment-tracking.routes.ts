
import { Router } from "express";

import { ShipmentTrackingController } from "../controllers/shipment-tracking.controller.js";
import { createMerchantAuthenticationMiddleware } from "../middlewares/merchant-authentication.middleware.js";

export function createShipmentTrackingRouter(
  controller: ShipmentTrackingController,
  authenticateMerchant: ReturnType<
    typeof createMerchantAuthenticationMiddleware
  >
): Router {
  const router = Router();

  router.get(
    "/tracking/:trackingNo",
    authenticateMerchant,
    controller.trackByTrackingNo
  );

  router.get(
    "/:shipmentRefNo/tracking",
    authenticateMerchant,
    controller.trackByShipmentRefNo
  );

  return router;
}
