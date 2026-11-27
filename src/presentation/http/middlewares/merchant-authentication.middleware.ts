
import { RequestHandler } from "express";

import { MerchantAuthenticationService } from "../../../application/services/merchant-authentication.service.js";

export function createMerchantAuthenticationMiddleware(
  merchantAuthenticationService: MerchantAuthenticationService
): RequestHandler {
  return async (req, res, next): Promise<void> => {
    try {
      const clientId = req.get("X-Client-Id");
      const clientSecret = req.get("X-Client-Secret");

      if (!clientId || !clientSecret) {
        res.status(401).json({
          success: false,
          message: "Merchant authentication required."
        });
        return;
      }

      const merchantRefNo =
        await merchantAuthenticationService.authenticate(
          clientId,
          clientSecret
        );

      if (!merchantRefNo) {
        res.status(401).json({
          success: false,
          message: "Invalid merchant credentials."
        });
        return;
      }

      res.locals.authenticatedMerchantRefNo = merchantRefNo;

      next();
    } catch (error) {
      next(error);
    }
  };
}
