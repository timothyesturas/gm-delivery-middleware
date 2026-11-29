
import { Request, Response, NextFunction } from "express";
import { CreateShipmentUseCase } from "../../../application/use-cases/create-shipment.use-case.js";
import { createShipmentSchema } from "../schemas/create-shipment.schema.js";

export class ShipmentController {
  constructor(
    private readonly createShipmentUseCase: CreateShipmentUseCase
  ) {}

  create = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const parsed = createShipmentSchema.safeParse(req.body);

      if (!parsed.success) {
        res.status(400).json({
          success: false,
          message: "Validation failed.",
          errors: parsed.error.issues.map((issue) => ({
            field: issue.path.join("."),
            message: issue.message
          }))
        });
        return;
      }

      const merchantRefNo = res.locals.authenticatedMerchantRefNo;

      if (!merchantRefNo) {
        res.status(401).json({
          success: false,
          message: "Merchant authentication required."
        });
        return;
      }

      const shipment = await this.createShipmentUseCase.execute(
        req.params.deliveryRequestRefNo as string,
        parsed.data.deliveryQuotationRefNo,
        merchantRefNo
      );

      res.status(201).json({
        success: true,
        message: "Shipment booked successfully.",
        data: shipment
      });
    } catch (error) {
      next(error);
    }
  };
}
