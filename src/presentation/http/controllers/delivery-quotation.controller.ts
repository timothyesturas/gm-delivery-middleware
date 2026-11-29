
import { Request, Response, NextFunction } from "express";
import { GetDeliveryQuotationsUseCase } from "../../../application/use-cases/get-delivery-quotations.use-case.js";

export class DeliveryQuotationController {
  constructor(
    private readonly getDeliveryQuotationsUseCase: GetDeliveryQuotationsUseCase
  ) {}

  getByDeliveryRequest = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const deliveryRequestRefNo = req.params.deliveryRequestRefNo;
      const merchantRefNo = res.locals.authenticatedMerchantRefNo;

      if (typeof deliveryRequestRefNo !== "string") {
        res.status(400).json({
          success: false,
          message: "Invalid delivery request reference number."
        });
        return;
      }

      if (!merchantRefNo) {
        res.status(401).json({
          success: false,
          message: "Merchant authentication required."
        });
        return;
      }

      const quotations =
        await this.getDeliveryQuotationsUseCase.execute(
          deliveryRequestRefNo,
          merchantRefNo
        );

      res.status(200).json({
        success: true,
        message: "Delivery quotations retrieved successfully.",
        data: quotations
      });
    } catch (error) {
      next(error);
    }
  };
}
