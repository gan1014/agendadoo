import { z } from "zod";

import { getServiceCatalogItem, type ServiceId } from "@/lib/booking-catalog";

function sanitizeText(value: string, allowNewlines = false) {
  const cleaned = value.replace(/\u0000/g, "");
  return allowNewlines
    ? cleaned.replace(/[\x01-\x08\x0B\x0C\x0E-\x1F\x7F]/g, "").trim()
    : cleaned.replace(/[\x00-\x1F\x7F]/g, " ").replace(/\s+/g, " ").trim();
}

const serviceIdEnum = z.enum([
  "website-development",
  "social-media-management",
  "ai-business-automation",
  "portfolio-website",
]);

export const selectedServiceSchema = z
  .object({
    serviceId: serviceIdEnum,
    packageId: z.string().transform((v) => sanitizeText(v)).pipe(z.string().min(1).max(60)),
    quantity: z.number().int().min(1).max(50),
    featureIds: z.array(z.string().max(60)).max(12),
    timeline: z.string().transform((v) => sanitizeText(v)).pipe(z.string().min(1).max(80)),
    description: z
      .string()
      .transform((v) => sanitizeText(v, true))
      .pipe(z.string().max(2000)),
    specialRequirements: z
      .string()
      .transform((v) => sanitizeText(v, true))
      .pipe(z.string().max(1000)),
  })
  .superRefine((val, ctx) => {
    const catalog = getServiceCatalogItem(val.serviceId as ServiceId);
    if (!catalog) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Unknown service selected.",
      });
      return;
    }

    if (!catalog.packages.some((p) => p.id === val.packageId)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: `Invalid package for ${catalog.title}.`,
        path: ["packageId"],
      });
    }

    if (
      val.quantity < catalog.quantityConfig.min ||
      val.quantity > catalog.quantityConfig.max
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: `Quantity for ${catalog.title} must be between ${catalog.quantityConfig.min} and ${catalog.quantityConfig.max}.`,
        path: ["quantity"],
      });
    }

    const validFeatures = new Set(catalog.features.map((f) => f.id));
    for (const fid of val.featureIds) {
      if (!validFeatures.has(fid)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `Invalid feature for ${catalog.title}.`,
          path: ["featureIds"],
        });
        break;
      }
    }

    if (!catalog.timelines.includes(val.timeline)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: `Invalid timeline for ${catalog.title}.`,
        path: ["timeline"],
      });
    }
  });

export const bookingCustomerSchema = z.object({
  name: z
    .string()
    .transform((v) => sanitizeText(v))
    .pipe(z.string().min(2, "Enter your full name.").max(100)),

  business: z
    .string()
    .transform((v) => sanitizeText(v))
    .pipe(z.string().max(150)),

  email: z
    .string()
    .transform((v) => sanitizeText(v).toLowerCase())
    .pipe(z.string().email("Enter a valid email address.").max(254)),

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

  additionalNotes: z
    .string()
    .transform((v) => sanitizeText(v, true))
    .pipe(z.string().max(2500)),

  clientBudget: z
    .string()
    .optional()
    .default("")
    .transform((v) => sanitizeText(v))
    .pipe(z.string().max(80)),
});

export const bookingPayloadSchema = z
  .object({
    items: z
      .array(selectedServiceSchema)
      .min(1, "Select at least one service.")
      .max(4, "Maximum of 4 services per booking."),
    customer: bookingCustomerSchema,
    additionalAmount: z
      .number({ message: "Additional amount must be a whole number in INR." })
      .int("Additional amount must be a whole number in INR.")
      .min(0, "Additional amount cannot be negative.")
      .max(10000000, "Additional amount cannot exceed ₹1,00,00,000.")
      .optional()
      .default(0),
    website: z.string().max(0),
  })
  .superRefine((val, ctx) => {
    const ids = val.items.map((item) => item.serviceId);
    if (new Set(ids).size !== ids.length) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Duplicate services are not allowed.",
        path: ["items"],
      });
    }
  });

export type BookingPayloadInput = z.infer<typeof bookingPayloadSchema>;
export type BookingCustomerInput = z.infer<typeof bookingCustomerSchema>;
