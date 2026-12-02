
import { z } from "zod";
import { DeliveryStopType } from "../../../domain/enums/delivery-stop-type.enum.js";

const nullableString = z.string().trim().nullable().optional()
  .transform((value) => value ?? null);

const nullableNonNegativeNumber = z.number()
  .nonnegative()
  .nullable()
  .optional()
  .transform((value) => value ?? null);

/**
 * Normalizes Philippine mobile numbers to E.164 format.
 *
 * Examples:
 * 09171234567  -> +639171234567
 * 9171234567   -> +639171234567
 * +639171234567 -> +639171234567
 *
 * Other countries must provide an E.164 number.
 */
function normalizePhoneNumber(
  phone: string,
  countryCode: string | null
): string | null {
  const trimmedPhone = phone.trim();

  if (countryCode === "PH") {
    if (/^09\d{9}$/.test(trimmedPhone)) {
      return `+63${trimmedPhone.substring(1)}`;
    }

    if (/^9\d{9}$/.test(trimmedPhone)) {
      return `+63${trimmedPhone}`;
    }
  }

  if (/^\+[1-9]\d{7,14}$/.test(trimmedPhone)) {
    return trimmedPhone;
  }

  return null;
}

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
    .transform((value) => value?.toUpperCase() ?? null),

  latitude: z.number().min(-90).max(90).nullable().optional()
    .transform((value) => value ?? null),

  longitude: z.number().min(-180).max(180).nullable().optional()
    .transform((value) => value ?? null),

  specialInstructions: nullableString
})
.superRefine((stop, context) => {
  if (stop.contactPhone === null) {
    return;
  }

  const normalizedPhone = normalizePhoneNumber(
    stop.contactPhone,
    stop.countryCode
  );

  if (normalizedPhone === null) {
    context.addIssue({
      code: z.ZodIssueCode.custom,
      message:
        "Invalid phone number. Philippine mobile numbers must use 09XXXXXXXXX, 9XXXXXXXXX, or valid +639XXXXXXXXX format. Other countries must use E.164 format.",
      path: ["contactPhone"]
    });
  }
})
.transform((stop) => ({
  ...stop,
  contactPhone:
    stop.contactPhone === null
      ? null
      : normalizePhoneNumber(
          stop.contactPhone,
          stop.countryCode
        )
}));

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
