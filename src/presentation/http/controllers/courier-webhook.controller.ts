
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
      const rawBody = req.rawBody;
      const requestBody = rawBody?.toString("utf8").trim();

      // Acknowledge Lalamove's initial webhook validation request.
      // It sends an empty JSON object without a signature.
      if (
        !rawBody ||
        rawBody.length === 0 ||
        (requestBody === "{}" && !req.header("x-courier-signature"))
      ) {
        res.status(200).json({
          success: true,
          message: "Webhook endpoint is reachable."
        });
        return;
      }

      // Other courier providers may send their signature in this header.
      // Lalamove's signature is included in its JSON payload.
      const signature = req.header("x-courier-signature") ?? "";

      // Lalamove signs the URL path after the domain.
      const requestPath = req.originalUrl.split("?")[0];

      const result = await this.processCourierWebhookUseCase.execute(
        String(req.params.courierConfigurationRefNo),
        signature,
        rawBody,
        requestPath
      );

      res.status(200).json({
        success: true,
        message: result.message,
        data: result
      });
    } catch (error) {
      if (
        error instanceof Error &&
        (
          error.message === "Invalid courier webhook signature." ||
          error.message === "Courier webhook signature is required."
        )
      ) {
        res.status(401).json({
          success: false,
          message: error.message
        });
        return;
      }

      next(error);
    }
  };
}
