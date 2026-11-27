
import { RequestHandler, Router } from "express";
import { DeliveryRequestController } from "../controllers/delivery-request.controller.js";

export function createDeliveryRequestRouter(
  controller: DeliveryRequestController,
  authenticateMerchant: RequestHandler
): Router {
  const router = Router();

  router.post("/", authenticateMerchant, controller.create);

  return router;
}
