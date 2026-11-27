
import { RequestHandler } from "express";

import { CreateDeliveryRequestUseCase } from "../../../application/use-cases/create-delivery-request.use-case.js";

import {
  createDeliveryRequestSchema
} from "../schemas/create-delivery-request.schema.js";

export class DeliveryRequestController {
  constructor(
    private readonly createDeliveryRequestUseCase: CreateDeliveryRequestUseCase
  ) {}

  create: RequestHandler = async (req, res, next) => {
    try {
      const validation = createDeliveryRequestSchema.safeParse(req.body);

      if (!validation.success) {
        res.status(400).json({
          success: false,
          message: "Invalid delivery request data.",
          errors: validation.error.flatten()
        });
        return;
      }

      const merchantRefNo = res.locals.authenticatedMerchantRefNo as
        | string
        | undefined;

      if (!merchantRefNo) {
        res.status(401).json({
          success: false,
          message: "Merchant authentication required."
        });
        return;
      }

      const deliveryRequest =
        await this.createDeliveryRequestUseCase.execute({
          ...validation.data,
          merchantRefNo
        });

      res.status(201).json({
        success: true,
        message: "Delivery request created successfully.",
        data: deliveryRequest
      });
    } catch (error) {
      next(error);
    }
  };
}
