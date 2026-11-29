import { z } from "zod";

export const cancelShipmentSchema = z
  .object({
    cancellationReason: z
      .string()
      .trim()
      .min(1)
      .max(500)
      .nullable()
      .optional()
  })
  .strict();

export type CancelShipmentInput = z.infer<
  typeof cancelShipmentSchema
>;