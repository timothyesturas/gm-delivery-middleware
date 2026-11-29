
import { Router } from "express";
import { CourierWebhookController } from "../controllers/courier-webhook.controller.js";

export function createCourierWebhookRouter(
  controller: CourierWebhookController
): Router {
  const router = Router();

  router.post(
    "/couriers/:courierConfigurationRefNo",
    controller.receive
  );

  return router;
}
