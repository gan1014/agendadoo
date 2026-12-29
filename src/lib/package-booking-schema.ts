import { z } from "zod";
import { EXCLUSIVE_OFFERS, PRICING_PACKAGES } from "@/lib/pricing-offers";

function sanitizeText(value: string, allowNewlines = false) {
  const cleaned = value.replace(/\u0000/g, "");
  return allowNewlines
    ? cleaned.replace(/[\x01-\x08\x0B\x0C\x0E-\x1F\x7F]/g, "").trim()
    : cleaned.replace(/[\x00-\x1F\x7F]/g, " ").replace(/\s+/g, " ").trim();
}

export const packageBookingSchema = z
  .object({
    itemKind: z.enum(["package", "offer"]),
    itemId: z
      .string()
      .transform((v) => sanitizeText(v))
      .pipe(z.string().min(1).max(80)),
    name: z
      .string()
      .transform((v) => sanitizeText(v))
      .pipe(z.string().min(2, "Enter your full name.").max(100)),
    business: z
      .string()
      .transform((v) => sanitizeText(v))
      .pipe(z.string().min(2, "Enter your business name.").max(150)),
    whatsapp: z
      .string()
      .transform((v) => sanitizeText(v))
      .pipe(
        z
          .string()
          .max(30)
          .regex(/^\+?[\d\s()-]+$/, "Enter a valid WhatsApp number.")
          .refine((value) => {
            const digits = value.replace(/\D/g, "");
            return digits.length >= 8 && digits.length <= 15;
          }, "Include your WhatsApp number with country code.")
      ),
    email: z
      .string()
      .transform((v) => sanitizeText(v).toLowerCase())
      .pipe(z.string().email("Enter a valid email address.").max(254)),
    businessCategory: z
      .string()
      .transform((v) => sanitizeText(v))
      .pipe(z.string().min(2, "Enter your business category.").max(100)),
    additionalRequirements: z
      .string()
      .optional()
      .default("")
      .transform((v) => sanitizeText(v, true))
      .pipe(z.string().max(2500)),
    website: z.string().max(0),
  })
  .superRefine((val, ctx) => {
    const exists =
      val.itemKind === "package"
        ? PRICING_PACKAGES.some((p) => p.id === val.itemId)
        : EXCLUSIVE_OFFERS.some((o) => o.id === val.itemId);

    if (!exists) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Selected package or offer was not found.",
        path: ["itemId"],
      });
    }
  });

export type PackageBookingInput = z.infer<typeof packageBookingSchema>;
