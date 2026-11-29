
import { Router } from "express";
import { ShipmentController } from "../controllers/shipment.controller.js";
import { createMerchantAuthenticationMiddleware } from "../middlewares/merchant-authentication.middleware.js";

export function createShipmentRouter(
  controller: ShipmentController,
  authenticateMerchant: ReturnType<typeof createMerchantAuthenticationMiddleware>
): Router {
  const router = Router({ mergeParams: true });

  router.post(
    "/",
    authenticateMerchant,
    controller.create
  );

  return router;
}
