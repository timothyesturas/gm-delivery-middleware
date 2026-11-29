
import { z } from "zod";

export const createShipmentSchema = z.object({
  deliveryQuotationRefNo: z
    .string()
    .trim()
    .min(1, "Delivery quotation reference number is required.")
    .max(15, "Invalid delivery quotation reference number.")
}).strict();

export type CreateShipmentInput = z.infer<
  typeof createShipmentSchema
>;
