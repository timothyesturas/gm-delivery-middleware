
import { Request, Response, NextFunction } from "express";
import { ProcessCourierWebhookUseCase } from "../../../application/use-cases/process-courier-webhook.use-case.js";

interface WebhookRequest extends Request {
  rawBody?: Buffer;
}

export class CourierWebhookController {
  constructor(
    private readonly processCourierWebhookUseCase: ProcessCourierWebhookUseCase
  ) {}

  receive = async (
    req: WebhookRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const signature = req.header("x-courier-signature");

      if (!signature) {
        res.status(401).json({
          success: false,
          message: "Courier webhook signature is required."
        });
        return;
      }

      if (!req.rawBody || req.rawBody.length === 0) {
        res.status(400).json({
          success: false,
          message: "Webhook request body is required."
        });
        return;
      }

      const result = await this.processCourierWebhookUseCase.execute(
        String(req.params.courierConfigurationRefNo),
        signature,
        req.rawBody
      );

      res.status(200).json({
        success: true,
        message: result.message,
        data: result
      });
    } catch (error) {
      if (
        error instanceof Error &&
        error.message === "Invalid courier webhook signature."
      ) {
        res.status(401).json({
          success: false,
          message: "Invalid courier webhook signature."
        });
        return;
      }

      next(error);
    }
  };
}
