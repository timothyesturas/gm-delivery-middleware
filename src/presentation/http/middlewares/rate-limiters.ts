
import { rateLimit } from "express-rate-limit";
import { env } from "../../../config/env.js";

function createRateLimitHandler(message: string) {
  return (_req: unknown, res: import("express").Response): void => {
    res.status(429).json({
      success: false,
      message,
      retryAfter: res.getHeader("Retry-After") ?? null
    });
  };
}

// General protection for all API endpoints.
export const apiIpRateLimiter = rateLimit({
  windowMs: env.API_RATE_LIMIT_WINDOW_MS,
  limit: env.API_RATE_LIMIT_MAX,
  standardHeaders: true,
  legacyHeaders: false,
  skip: (req) => req.method === "OPTIONS",
  handler: createRateLimitHandler(
    "Too many requests. Please try again later."
  )
});

// Separate limit for courier webhook traffic.
export const webhookRateLimiter = rateLimit({
  windowMs: env.WEBHOOK_RATE_LIMIT_WINDOW_MS,
  limit: env.WEBHOOK_RATE_LIMIT_MAX,
  standardHeaders: true,
  legacyHeaders: false,
  skip: (req) => req.method === "OPTIONS",
  handler: createRateLimitHandler(
    "Too many webhook requests. Please try again later."
  )
});

// Merchant-specific protection.
// This middleware must only execute after successful merchant authentication.
export const merchantRateLimiter = rateLimit({
  windowMs: env.MERCHANT_RATE_LIMIT_WINDOW_MS,
  limit: env.MERCHANT_RATE_LIMIT_MAX,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (_req, res) => {
    const merchantRefNo = res.locals.authenticatedMerchantRefNo as
      | string
      | undefined;

    if (!merchantRefNo) {
      throw new Error(
        "Authenticated merchant reference is missing."
      );
    }

    return `merchant:${merchantRefNo}`;
  },
  handler: createRateLimitHandler(
    "Merchant API rate limit exceeded. Please try again later."
  )
});
