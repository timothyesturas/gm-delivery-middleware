
import express from "express";
import cors from "cors";
import helmet from "helmet";
import { pinoHttp } from "pino-http";

import { env } from "./config/env.js";
import { deliveryRequestRouter } from "./infrastructure/dependency-container.js";

// Create the Express application
const app = express();

// Configure global middleware
app.use(helmet());
app.use(cors());
app.use(express.json({ limit: "1mb" }));
app.use(pinoHttp());
app.use(
  `${env.API_PREFIX}/delivery-requests`,
  deliveryRequestRouter
);

// Basic health check endpoint
app.get("/health", (_req, res) => {
  res.status(200).json({
    success: true,
    message: `${env.APP_NAME} is running.`,
    timestamp: new Date().toISOString()
  });
});

export default app;
