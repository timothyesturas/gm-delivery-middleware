
import { z } from "zod";
import { DeliveryStopType } from "../../../domain/enums/delivery-stop-type.enum.js"

const nullableString = z.string().trim().nullable().optional()
  .transform((value) => value ?? null);

const nullableNonNegativeNumber = z.number()
  .nonnegative()
  .nullable()
  .optional()
  .transform((value) => value ?? null);

const deliveryStopSchema = z.object({
  stopType: z.nativeEnum(DeliveryStopType),
  stopSequence: z.number().int().positive(),

  contactName: nullableString,
  contactPhone: nullableString,

  addressLine: z.string().trim().min(1).max(500),
  city: nullableString,
  province: nullableString,
  postalCode: nullableString,
  countryCode: z.string().trim().length(2).nullable().optional()
    .transform((value) => value ?? null),

  latitude: z.number().min(-90).max(90).nullable().optional()
    .transform((value) => value ?? null),

  longitude: z.number().min(-180).max(180).nullable().optional()
    .transform((value) => value ?? null),

  specialInstructions: nullableString
});

const deliveryItemSchema = z.object({
  externalProductRefNo: nullableString,
  itemDescription: z.string().trim().min(1).max(500),
  quantity: z.number().int().positive(),

  weight: nullableNonNegativeNumber,
  length: nullableNonNegativeNumber,
  width: nullableNonNegativeNumber,
  height: nullableNonNegativeNumber,
  declaredValue: nullableNonNegativeNumber,

  specialInstructions: nullableString
});

export const createDeliveryRequestSchema = z.object({
  merchantOrderRefNo: nullableString,
  specialInstructions: nullableString,

  stops: z.array(deliveryStopSchema).min(2),
  items: z.array(deliveryItemSchema).min(1)
}).strict().superRefine((input, context) => {
  const sequences = input.stops.map((stop) => stop.stopSequence);

  if (new Set(sequences).size !== sequences.length) {
    context.addIssue({
      code: z.ZodIssueCode.custom,
      message: "Stop sequences must be unique.",
      path: ["stops"]
    });
  }

  const pickupSequences = input.stops
    .filter((stop) => stop.stopType === DeliveryStopType.PICKUP)
    .map((stop) => stop.stopSequence);

  const dropoffSequences = input.stops
    .filter((stop) => stop.stopType === DeliveryStopType.DROPOFF)
    .map((stop) => stop.stopSequence);

  if (pickupSequences.length === 0) {
    context.addIssue({
      code: z.ZodIssueCode.custom,
      message: "At least one pickup stop is required.",
      path: ["stops"]
    });
  }

  if (dropoffSequences.length === 0) {
    context.addIssue({
      code: z.ZodIssueCode.custom,
      message: "At least one drop-off stop is required.",
      path: ["stops"]
    });
  }

  if (
    pickupSequences.length > 0 &&
    dropoffSequences.length > 0 &&
    Math.min(...pickupSequences) >= Math.min(...dropoffSequences)
  ) {
    context.addIssue({
      code: z.ZodIssueCode.custom,
      message: "Pickup stops must appear before drop-off stops.",
      path: ["stops"]
    });
  }
});

export type CreateDeliveryRequestBody = z.infer<
  typeof createDeliveryRequestSchema
>;
