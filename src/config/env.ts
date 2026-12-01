
import dotenv from "dotenv";
import { z } from "zod";

// Load environment variables from .env
dotenv.config();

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
    ]),

    // Number of trusted reverse-proxy hops.
    TRUST_PROXY_HOPS: z.coerce
        .number()
        .int()
        .min(0)
        .max(5)
        .default(0),

    // General API IP rate limit.
    API_RATE_LIMIT_WINDOW_MS: z.coerce
        .number()
        .int()
        .min(1000)
        .default(900000),

    API_RATE_LIMIT_MAX: z.coerce
        .number()
        .int()
        .min(1)
        .default(300),

    // Authenticated merchant rate limit.
    MERCHANT_RATE_LIMIT_WINDOW_MS: z.coerce
        .number()
        .int()
        .min(1000)
        .default(900000),

    MERCHANT_RATE_LIMIT_MAX: z.coerce
        .number()
        .int()
        .min(1)
        .default(120),

    // Courier webhook rate limit.
    WEBHOOK_RATE_LIMIT_WINDOW_MS: z.coerce
        .number()
        .int()
        .min(1000)
        .default(900000),

    WEBHOOK_RATE_LIMIT_MAX: z.coerce
        .number()
        .int()
        .min(1)
        .default(600)
});

// Validate environment variables.
const parsedEnv = envSchema.safeParse(process.env);

if (!parsedEnv.success) {
    console.error("Invalid environment configuration:");

    console.error(
        parsedEnv.error.format()
    );

    process.exit(1);
}

export const env = parsedEnv.data;
