import { z } from "zod";

import { services } from "@/lib/site";

function sanitizeText(value: string, allowNewlines = false) {
  const cleaned = value.replace(/\u0000/g, "");
  return allowNewlines
    ? cleaned.replace(/[\x01-\x08\x0B\x0C\x0E-\x1F\x7F]/g, "").trim()
    : cleaned.replace(/[\x00-\x1F\x7F]/g, " ").replace(/\s+/g, " ").trim();
}

export const leadSchema = z.object({
  name: z
    .string()
    .transform((v) => sanitizeText(v))
    .pipe(z.string().min(2, "Enter your name.").max(100)),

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
        }, "Include your WhatsApp number and country code.")
    ),

  service: z.string().refine(
    (value) =>
      services.some((item) => item.id === value) ||
      ["multiple", "not-sure"].includes(value),
    "Select a service."
  ),

  budget: z
    .string()
    .transform((v) => sanitizeText(v))
    .pipe(
      z
        .string()
        .min(2, "Enter an approximate budget or 'Not sure'.")
        .max(100)
    ),

  description: z
    .string()
    .transform((v) => sanitizeText(v, true))
    .pipe(
      z
        .string()
        .min(15, "Tell us a little more about your project.")
        .max(4000)
    ),

  website: z.string().max(0),
});

export type LeadInput = z.infer<typeof leadSchema>;
