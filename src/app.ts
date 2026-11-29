
import express from "express";
import cors from "cors";
import helmet from "helmet";
import { pinoHttp } from "pino-http";

import { env } from "./config/env.js";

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

// Global middleware
app.use(helmet());
app.use(cors());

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

app.use(pinoHttp());

// Webhooks
app.use(
  `${env.API_PREFIX}/webhooks`,
  courierWebhookRouter
);

// API routes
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

// Health check
app.get("/health", (_req, res) => {
  res.status(200).json({
    success: true,
    message: `${env.APP_NAME} is running.`,
    timestamp: new Date().toISOString()
  });
});

export default app;
