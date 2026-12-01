import app from "./app.js";
import { env } from "./config/env.js";
import { database, checkDatabaseConnection } from "./config/database.js";

import { PostgresCourierOperationRepository } from "./infrastructure/database/repositories/courier-operation.repository.js";
import { CourierOperationRecoveryWorker } from "./infrastructure/workers/courier-operation-recovery.worker.js";

async function startServer(): Promise<void> {
  try {
    await checkDatabaseConnection();

    const courierOperationRecoveryWorker =
      new CourierOperationRecoveryWorker(
        new PostgresCourierOperationRepository()
      );

    courierOperationRecoveryWorker.start();

    const server = app.listen(env.APP_PORT, () => {
      console.log(`${env.APP_NAME} is running.`);
      console.log(`Environment: ${env.NODE_ENV}`);
      console.log(`API URL: http://localhost:${env.APP_PORT}${env.API_PREFIX}`);
      console.log(`Health check: http://localhost:${env.APP_PORT}/health`);
    });

    let isShuttingDown = false;

    const shutdown = async (signal: string): Promise<void> => {
      if (isShuttingDown) {
        return;
      }

      isShuttingDown = true;

      console.log(`${signal} received. Shutting down server...`);

      courierOperationRecoveryWorker.stop();

      server.close(async () => {
        await database.end();

        console.log("HTTP server and database connections closed.");
        process.exit(0);
      });
    };

    process.on("SIGTERM", () => void shutdown("SIGTERM"));
    process.on("SIGINT", () => void shutdown("SIGINT"));
  } catch (error) {
    console.error("Failed to start the application:", error);
    await database.end();
    process.exit(1);
  }
}

void startServer();