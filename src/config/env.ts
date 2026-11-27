
import dotenv from "dotenv";
import { z } from "zod";

// Load environment variables from .env
dotenv.config();

// Define environment variable validation rules
const envSchema = z.object({
    NODE_ENV: z
        .enum(["development", "production", "test"])
        .default("development"),

    APP_NAME: z.string().min(1),

    APP_PORT: z.coerce.number().int().min(1).max(65535),

    API_PREFIX: z.string().startsWith("/"),

    DATABASE_HOST: z.string().min(1),

    DATABASE_PORT: z.coerce.number().int().min(1).max(65535),

    DATABASE_NAME: z.string().min(1),

    DATABASE_USER: z.string().min(1),

    DATABASE_PASSWORD: z.string().min(1),

    DATABASE_SSL: z
        .enum(["true", "false"])
        .transform((value) => value === "true"),

    LOG_LEVEL: z.enum([
        "fatal",
        "error",
        "warn",
        "info",
        "debug",
        "trace",
        "silent"
    ])
});

// Validate environment variables
const parsedEnv = envSchema.safeParse(process.env);

if (!parsedEnv.success) {
    console.error("Invalid environment configuration:");

    console.error(
        parsedEnv.error.format()
    );

    process.exit(1);
}

// Export validated environment configuration
export const env = parsedEnv.data;
