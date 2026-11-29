
import { Request, Response, NextFunction } from "express";
import { z } from "zod";

import { TrackShipmentUseCase } from "../../../application/use-cases/track-shipment.use-case.js";

const shipmentRefNoSchema = z.string().trim().min(1).max(15);
const trackingNoSchema = z.string().trim().min(1).max(100);

export class ShipmentTrackingController {
  constructor(
    private readonly trackShipmentUseCase: TrackShipmentUseCase
  ) {}

  trackByShipmentRefNo = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const parsed = shipmentRefNoSchema.safeParse(
        req.params.shipmentRefNo
      );

      if (!parsed.success) {
        res.status(400).json({
          success: false,
          message: "Invalid shipment reference number."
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

      const shipment =
        await this.trackShipmentUseCase.executeByShipmentRefNo(
          parsed.data,
          merchantRefNo
        );

      res.status(200).json({
        success: true,
        message: "Shipment tracking retrieved successfully.",
        data: shipment
      });
    } catch (error) {
      next(error);
    }
  };

  trackByTrackingNo = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const parsed = trackingNoSchema.safeParse(
        req.params.trackingNo
      );

      if (!parsed.success) {
        res.status(400).json({
          success: false,
          message: "Invalid tracking number."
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

      const shipment =
        await this.trackShipmentUseCase.executeByTrackingNo(
          parsed.data,
          merchantRefNo
        );

      res.status(200).json({
        success: true,
        message: "Shipment tracking retrieved successfully.",
        data: shipment
      });
    } catch (error) {
      next(error);
    }
  };
}
