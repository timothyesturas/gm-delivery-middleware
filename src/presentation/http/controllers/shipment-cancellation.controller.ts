import { Request, Response, NextFunction } from "express";
import { CancelShipmentUseCase } from "../../../application/use-cases/cancel-shipment.use-case.js";
import { cancelShipmentSchema } from "../schemas/cancel-shipment.schema.js";

export class ShipmentCancellationController {
    constructor(
        private readonly cancelShipmentUseCase: CancelShipmentUseCase
    ) { }

    cancel = async (
        req: Request,
        res: Response,
        next: NextFunction
    ): Promise<void> => {
        try {
            const parsed = cancelShipmentSchema.safeParse(req.body);

            if (!parsed.success) {
                res.status(400).json({
                    success: false,
                    message: "Validation failed.",
                    errors: parsed.error.flatten()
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

            const shipmentRefNo = String(req.params.shipmentRefNo);

            const shipment = await this.cancelShipmentUseCase.execute(
                shipmentRefNo,
                merchantRefNo,
                parsed.data.cancellationReason ?? null
            );

            res.status(200).json({
                success: true,
                message: "Shipment cancelled successfully.",
                data: shipment
            });
        } catch (error) {
            next(error);
        }
    };
}