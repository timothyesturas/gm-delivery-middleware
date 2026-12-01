
import express from "express";
import cors from "cors";
import helmet from "helmet";
import { pinoHttp } from "pino-http";

import { env } from "./config/env.js";

import {
  apiIpRateLimiter,
  webhookRateLimiter
} from "./presentation/http/middlewares/rate-limiters.js";

import {
  deliveryRequestRouter,
  deliveryQuotationRouter,
  deliveryQuotationSelectionRouter,
  shipmentRouter,
  shipmentTrackingRouter,
  shipmentCancellationRouter,
  courierWebhookRouter
} from "./infrastructure/dependency-container.js";

const app = express();

// Explicit proxy configuration.
// Set TRUST_PROXY_HOPS=1 when deployed behind the Cloud Run proxy.
app.set("trust proxy", env.TRUST_PROXY_HOPS);

// Security headers.
app.use(helmet());

// CORS.
app.use(cors());

// HTTP request logging.
app.use(pinoHttp());

// General IP rate limiting.
// Applied before parsing request bodies.
app.use(env.API_PREFIX, apiIpRateLimiter);

// JSON request parsing.
app.use(
  express.json({
    limit: "1mb",
    verify: (req, _res, buffer) => {
      (
        req as typeof req & { rawBody?: Buffer }
      ).rawBody = Buffer.from(buffer);
    }
  })
);

// Webhooks have their own additional IP rate limit.
app.use(
  `${env.API_PREFIX}/webhooks`,
  webhookRateLimiter,
  courierWebhookRouter
);

// Merchant-protected API routes.
// Merchant rate limiting is applied by authentication middleware.
app.use(
  `${env.API_PREFIX}/delivery-requests`,
  deliveryRequestRouter
);

app.use(
  `${env.API_PREFIX}/delivery-quotations`,
  deliveryQuotationRouter
);

app.use(
  `${env.API_PREFIX}/delivery-requests`,
  deliveryQuotationSelectionRouter
);

app.use(
  `${env.API_PREFIX}/delivery-requests/:deliveryRequestRefNo/shipments`,
  shipmentRouter
);

app.use(
  `${env.API_PREFIX}/shipments`,
  shipmentTrackingRouter
);

app.use(
  `${env.API_PREFIX}/shipments`,
  shipmentCancellationRouter
);

// Health check remains outside API rate limits.
app.get("/health", (_req, res) => {
  res.status(200).json({
    success: true,
    message: `${env.APP_NAME} is running.`,
    timestamp: new Date().toISOString()
  });
});

export default app;
