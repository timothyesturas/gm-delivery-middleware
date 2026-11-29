
import { Request, Response, NextFunction } from "express";
import { SelectDeliveryQuotationUseCase } from "../../../application/use-cases/select-delivery-quotation.use-case.js";

export class DeliveryQuotationSelectionController {
  constructor(
    private readonly selectDeliveryQuotationUseCase: SelectDeliveryQuotationUseCase
  ) {}

  select = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const { deliveryRequestRefNo, deliveryQuotationRefNo } = req.params;

      if (
        typeof deliveryRequestRefNo !== "string" ||
        typeof deliveryQuotationRefNo !== "string"
      ) {
        res.status(400).json({
          success: false,
          message: "Invalid delivery request or quotation reference number."
        });
        return;
      }

      const merchantRefNo = res.locals.authenticatedMerchantRefNo as
        | string
        | undefined;

      if (!merchantRefNo) {
        res.status(401).json({
          success: false,
          message: "Merchant authentication is required."
        });
        return;
      }

      await this.selectDeliveryQuotationUseCase.execute(
        deliveryRequestRefNo,
        deliveryQuotationRefNo,
        merchantRefNo
      );

      res.status(200).json({
        success: true,
        message: "Delivery quotation selected successfully."
      });
    } catch (error) {
      next(error);
    }
  };
}
