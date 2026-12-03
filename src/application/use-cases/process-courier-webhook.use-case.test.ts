
import { createHmac } from "node:crypto";
import { describe, expect, it } from "vitest";

import { ProcessCourierWebhookUseCase } from "./process-courier-webhook.use-case.js";

describe("ProcessCourierWebhookUseCase - Lalamove signature", () => {
    const apiKey = "pk_test_unit_test_key";
    const apiSecret = "unit-test-secret";
    const requestPath =
        "/api/v1/webhooks/couriers/CCF202611270003";

    const timestamp = 1796223184;

    const data = {
        eventId: "TEST-EVENT-001",
        eventType: "ORDER_STATUS_CHANGED",
        order: {
            orderId: "TEST-ORDER-001",
            status: "PICKED_UP"
        }
    };

    const generateSignature = (
        lineEnding: "\n" | "\r\n"
    ): string => {
        const body = JSON.stringify(data);

        const rawSignature = [
            String(timestamp),
            "POST",
            requestPath,
            "",
            body
        ].join(lineEnding);

        return createHmac("sha256", apiSecret)
            .update(rawSignature, "utf8")
            .digest("hex");
    };

    const createUseCase = (): ProcessCourierWebhookUseCase => {
        return new ProcessCourierWebhookUseCase(
            undefined as never,
            undefined as never,
            undefined as never,
            undefined as never,
            undefined as never
        );
    };

    const verify = (
        useCase: ProcessCourierWebhookUseCase,
        payload: Record<string, unknown>
    ): boolean => {
        const method = Reflect.get(
            useCase,
            "verifyLalamoveSignature"
        ) as (
            payload: Record<string, unknown>,
            requestPath: string,
            credentials: {
                apiKey: string;
                apiSecret: string;
            }
        ) => boolean;

        return method.call(
            useCase,
            payload,
            requestPath,
            { apiKey, apiSecret }
        );
    };

    it("accepts a valid signature using LF line endings", () => {
        const useCase = createUseCase();

        const payload = {
            apiKey,
            timestamp,
            signature: generateSignature("\n"),
            data
        };

        expect(verify(useCase, payload)).toBe(true);
    });

    it("rejects a signature generated using CRLF line endings", () => {
        const useCase = createUseCase();

        const payload = {
            apiKey,
            timestamp,
            signature: generateSignature("\r\n"),
            data
        };

        expect(verify(useCase, payload)).toBe(false);
    });

    it("rejects an invalid signature", () => {
        const useCase = createUseCase();

        const payload = {
            apiKey,
            timestamp,
            signature: "0".repeat(64),
            data
        };

        expect(verify(useCase, payload)).toBe(false);
    });

    it("rejects a mismatched API key", () => {
        const useCase = createUseCase();

        const payload = {
            apiKey: "pk_test_wrong_key",
            timestamp,
            signature: generateSignature("\n"),
            data
        };

        expect(verify(useCase, payload)).toBe(false);
    });


    it("verifies a signature using the configured Lalamove credentials", () => {
        const credentials = JSON.parse(
            process.env.LALAMOVE_SANDBOX_CREDENTIALS ?? "{}"
        ) as {
            apiKey?: string;
            apiSecret?: string;
        };

        expect(credentials.apiKey).toBeTruthy();
        expect(credentials.apiSecret).toBeTruthy();

        const useCase = createUseCase();

        const body = JSON.stringify(data);

        const rawSignature = [
            String(timestamp),
            "POST",
            requestPath,
            "",
            body
        ].join("\n");

        const signature = createHmac(
            "sha256",
            credentials.apiSecret!
        )
            .update(rawSignature, "utf8")
            .digest("hex");

        const payload = {
            apiKey: credentials.apiKey,
            timestamp,
            signature,
            data
        };

        const method = Reflect.get(
            useCase,
            "verifyLalamoveSignature"
        ) as (
            payload: Record<string, unknown>,
            requestPath: string,
            credentials: {
                apiKey: string;
                apiSecret: string;
            }
        ) => boolean;

        expect(
            method.call(useCase, payload, requestPath, {
                apiKey: credentials.apiKey!,
                apiSecret: credentials.apiSecret!
            })
        ).toBe(true);
    });

});
