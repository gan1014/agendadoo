import { NextRequest, NextResponse } from "next/server";
import { createHmac, randomBytes, randomUUID } from "node:crypto";
import { promises as fs } from "node:fs";
import path from "node:path";
import { getAdminClient } from "@/lib/supabase";
import { bookingPayloadSchema } from "@/lib/booking-schema";
import {
  calculateBookingEstimate,
  CURRENCY,
  formatPrice,
  QUOTATION_DISCLAIMER,
  type CalculatedServiceLine,
} from "@/lib/booking-catalog";
import {
  generateQuotationPdf,
  signPdfData,
  type QuotationPdfData,
} from "@/lib/booking-pdf";
import { sendBookingEmails } from "@/lib/booking-email";

export const runtime = "nodejs";

/* ── Local demo-mode rate limiting ───────────────────────────── */

const LOCAL_WINDOW_MS = 15 * 60 * 1000;
const LOCAL_MAX_ATTEMPTS = 5;

const localAttempts = new Map<
  string,
  { windowStart: number; attempts: number }
>();

function localAllows(key: string) {
  const now = Date.now();
  const entry = localAttempts.get(key);

  if (!entry || now - entry.windowStart > LOCAL_WINDOW_MS) {
    localAttempts.set(key, { windowStart: now, attempts: 1 });
    return true;
  }

  entry.attempts += 1;
  return entry.attempts <= LOCAL_MAX_ATTEMPTS;
}

function generateBookingReference(): string {
  const year = new Date().getFullYear();
  const suffix = randomBytes(3).toString("hex").toUpperCase();
  return `AGD-${year}-${suffix}`;
}

function buildLeadDescription(
  bookingReference: string,
  lines: CalculatedServiceLine[],
  serviceEstimateTotal: number,
  additionalAmount: number,
  updatedTotal: number,
  additionalNotes: string,
  clientBudget?: string
): string {
  const sections: string[] = [
    `Booking Reference: ${bookingReference}`,
    `Service Estimate: ${formatPrice(serviceEstimateTotal)} ${CURRENCY}`,
    ...(additionalAmount > 0
      ? [
          `Customer Additional Amount: +${formatPrice(additionalAmount)} ${CURRENCY}`,
          `Updated Estimated Total: ${formatPrice(updatedTotal)} ${CURRENCY}`,
        ]
      : [`Estimated Starting Total: ${formatPrice(updatedTotal)} ${CURRENCY}`]),
    ...(clientBudget ? [`Client Expected Budget: ${clientBudget}`] : []),
    "",
    "Selected Services:",
  ];

  for (const line of lines) {
    sections.push(
      `- ${line.title} (Est. ${formatPrice(line.subtotal)}${line.priceSuffix ? ` ${line.priceSuffix}` : ""})`
    );
    sections.push(`  Package: ${line.packageLabel}`);
    sections.push(`  Scope: ${line.quantityLabel}`);
    sections.push(`  Timeline: ${line.timeline}`);
    if (line.features.length > 0) {
      sections.push(
        `  Add-ons: ${line.features.map((f) => f.label).join(", ")}`
      );
    }
    if (line.description) {
      sections.push(`  Notes: ${line.description}`);
    }
    if (line.specialRequirements) {
      sections.push(`  Special requirements: ${line.specialRequirements}`);
    }
  }

  if (additionalNotes) {
    sections.push("", `Additional Project Info: ${additionalNotes}`);
  }

  sections.push("", `Disclaimer: ${QUOTATION_DISCLAIMER}`);

  return sections.join("\n").slice(0, 4000);
}

async function storeLocalBooking(record: {
  bookingReference: string;
  name: string;
  business: string;
  email: string;
  whatsapp: string;
  service: string;
  budget: string;
  description: string;
  estimatedTotal: number;
  serviceEstimateTotal: number;
  additionalAmount: number;
  lines: CalculatedServiceLine[];
  emailStatus: string;
  createdAtIso: string;
}) {
  const directory = path.join(process.cwd(), ".data");
  const file = path.join(directory, "leads.json");

  let records: unknown[] = [];

  try {
    records = JSON.parse(await fs.readFile(file, "utf8"));
    if (!Array.isArray(records)) records = [];
  } catch {
    records = [];
  }

  const id = randomUUID();

  records.push({
    id,
    booking_reference: record.bookingReference,
    name: record.name,
    business_name: record.business || null,
    email: record.email,
    whatsapp: record.whatsapp,
    service: record.service,
    budget: record.budget,
    description: record.description,
    estimated_total: record.estimatedTotal,
    service_estimate_total: record.serviceEstimateTotal,
    additional_amount: record.additionalAmount,
    currency: CURRENCY,
    booking_details: record.lines,
    email_status: record.emailStatus,
    status: "new",
    created_at: record.createdAtIso,
    storage: "local-fallback",
  });

  await fs.mkdir(directory, { recursive: true });
  await fs.writeFile(file, JSON.stringify(records, null, 2), "utf8");
  return id;
}

export async function POST(request: NextRequest) {
  try {
    const siteUrl = process.env.NEXT_PUBLIC_SITE_URL;
    const requestOrigin = request.headers.get("origin");

    if (siteUrl) {
      let expectedOrigin: string;
      try {
        expectedOrigin = new URL(siteUrl).origin;
      } catch {
        return NextResponse.json(
          { error: "Server configuration error." },
          { status: 500 }
        );
      }

      const isDevLocalhost =
        process.env.NODE_ENV === "development" &&
        Boolean(
          requestOrigin &&
            /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(requestOrigin)
        );

      if (requestOrigin !== expectedOrigin && !isDevLocalhost) {
        return NextResponse.json(
          { error: "Invalid origin." },
          { status: 403 }
        );
      }
    } else if (process.env.NODE_ENV !== "development") {
      const host =
        request.headers.get("x-forwarded-host")?.split(",")[0]?.trim() ||
        request.headers.get("host");
      const proto =
        request.headers.get("x-forwarded-proto")?.split(",")[0]?.trim() ||
        request.nextUrl.protocol.replace(":", "");
      const hostOrigin = host ? `${proto}://${host}` : null;

      if (
        requestOrigin !== request.nextUrl.origin &&
        (!hostOrigin || requestOrigin !== hostOrigin)
      ) {
        return NextResponse.json(
          { error: "Invalid origin." },
          { status: 403 }
        );
      }
    }

    if (
      !request.headers.get("content-type")?.includes("application/json")
    ) {
      return NextResponse.json(
        { error: "Invalid request." },
        { status: 415 }
      );
    }

    const supabase = getAdminClient();
    const secret = process.env.RATE_LIMIT_SECRET;
    const localFallback =
      process.env.NODE_ENV !== "production" &&
      process.env.LEADS_LOCAL_FALLBACK === "true";

    const useSupabase = Boolean(supabase && secret);
    const useLocal = !useSupabase && localFallback;

    if (!useSupabase && !useLocal) {
      return NextResponse.json(
        { error: "Bookings are currently unavailable." },
        { status: 503 }
      );
    }

    const ip =
      request.headers
        .get("x-vercel-forwarded-for")
        ?.split(",")[0]
        ?.trim() ||
      request.headers
        .get("x-forwarded-for")
        ?.split(",")[0]
        ?.trim() ||
      (process.env.NODE_ENV === "development"
        ? "local-development"
        : "unknown");

    const fingerprint = secret
      ? createHmac("sha256", secret).update(ip).digest("hex")
      : createHmac("sha256", "agendado-local-dev")
          .update(ip)
          .digest("hex");

    if (useSupabase) {
      const { data: allowed, error: limitError } = await supabase!.rpc(
        "allow_lead_request",
        { p_key: fingerprint }
      );

      if (limitError) {
        return NextResponse.json(
          { error: "Please try again later." },
          { status: 503 }
        );
      }

      if (!allowed) {
        return NextResponse.json(
          { error: "Too many booking requests. Please try again later." },
          {
            status: 429,
            headers: { "Retry-After": "900" },
          }
        );
      }
    } else if (!localAllows(fingerprint)) {
      return NextResponse.json(
        { error: "Too many booking requests. Please try again later." },
        {
          status: 429,
          headers: { "Retry-After": "900" },
        }
      );
    }

    /* Bounded body read (32 KB cap) */
    const reader = request.body?.getReader();
    if (!reader) {
      return NextResponse.json(
        { error: "Missing body." },
        { status: 400 }
      );
    }

    const decoder = new TextDecoder();
    let size = 0;
    let body = "";

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > 32000) {
        await reader.cancel();
        return NextResponse.json(
          { error: "Request too large." },
          { status: 413 }
        );
      }
      body += decoder.decode(value, { stream: true });
    }
    body += decoder.decode();

    let json: unknown;
    try {
      json = JSON.parse(body);
    } catch {
      return NextResponse.json(
        { error: "Invalid request." },
        { status: 400 }
      );
    }

    const parsed = bookingPayloadSchema.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            parsed.error.issues[0]?.message ||
            "Please check your booking details.",
        },
        { status: 422 }
      );
    }

    const payload = parsed.data;
    const estimate = calculateBookingEstimate(payload.items);

    if (estimate.lines.length === 0) {
      return NextResponse.json(
        { error: "Select at least one valid service." },
        { status: 422 }
      );
    }

    const bookingReference = generateBookingReference();
    const createdAtIso = new Date().toISOString();
    const serviceColumn =
      estimate.lines.length === 1 ? estimate.lines[0].serviceId : "multiple";
    const serviceEstimateTotal = estimate.estimatedTotal;
    const additionalAmount = payload.additionalAmount ?? 0;
    const updatedEstimatedTotal = serviceEstimateTotal + additionalAmount;
    const clientBudget = payload.customer.clientBudget || "";
    const budgetColumn = (
      additionalAmount > 0
        ? `Est. ${formatPrice(updatedEstimatedTotal)} (Svc ${formatPrice(serviceEstimateTotal)} + Addl ${formatPrice(additionalAmount)})${clientBudget ? ` | Target ${clientBudget}` : ""} (${bookingReference})`
        : clientBudget
          ? `Est. ${formatPrice(updatedEstimatedTotal)} | Budget: ${clientBudget} (${bookingReference})`
          : `Est. ${formatPrice(updatedEstimatedTotal)} (${bookingReference})`
    ).slice(0, 160);
    const descriptionColumn = buildLeadDescription(
      bookingReference,
      estimate.lines,
      serviceEstimateTotal,
      additionalAmount,
      updatedEstimatedTotal,
      payload.customer.additionalNotes,
      clientBudget || undefined
    );

    const pdfData: QuotationPdfData = {
      bookingReference,
      createdAtIso,
      customer: {
        name: payload.customer.name,
        business: payload.customer.business || undefined,
        email: payload.customer.email,
        whatsapp: payload.customer.whatsapp,
        additionalNotes: payload.customer.additionalNotes || undefined,
        clientBudget: clientBudget || undefined,
      },
      lines: estimate.lines,
      estimatedTotal: updatedEstimatedTotal,
      serviceEstimateTotal,
      additionalAmount,
    };

    /* Generate PDF first so we can attach it to email and sign download token */
    let pdfBytes: Uint8Array | null = null;
    try {
      pdfBytes = await generateQuotationPdf(pdfData);
    } catch (err) {
      console.error("PDF generation failed:", err);
    }

    const pdfToken = signPdfData(pdfData);

    /* Save booking to Supabase (or local fallback in dev) */
    let insertedId: string | undefined;

    if (useSupabase) {
      const duplicateCutoff = new Date(
        Date.now() - 15 * 60 * 1000
      ).toISOString();

      const { data: existingLead, error: duplicateCheckError } =
        await supabase!
          .from("leads")
          .select("id")
          .eq("email", payload.customer.email)
          .eq("service", serviceColumn)
          .gte("created_at", duplicateCutoff)
          .limit(1);

      if (duplicateCheckError) {
        console.error("Duplicate booking check failed.");
        return NextResponse.json(
          { error: "Booking could not be saved." },
          { status: 500 }
        );
      }

      if (existingLead && existingLead.length > 0) {
        return NextResponse.json(
          {
            error:
              "A similar booking was already submitted recently. We will be in touch soon.",
          },
          { status: 409 }
        );
      }

      const extendedInsert = await supabase!
        .from("leads")
        .insert({
          name: payload.customer.name,
          business_name: payload.customer.business || null,
          email: payload.customer.email,
          whatsapp: payload.customer.whatsapp,
          service: serviceColumn,
          budget: budgetColumn,
          description: descriptionColumn,
          booking_reference: bookingReference,
          booking_details: estimate.lines,
          estimated_total: updatedEstimatedTotal,
          currency: CURRENCY,
          email_status: "pending",
        })
        .select("id")
        .single();

      if (extendedInsert.error) {
        /* Fallback to base 001_agendado.sql columns if 002_booking_fields.sql has not been applied */
        const baseInsert = await supabase!
          .from("leads")
          .insert({
            name: payload.customer.name,
            business_name: payload.customer.business || null,
            email: payload.customer.email,
            whatsapp: payload.customer.whatsapp,
            service: serviceColumn,
            budget: budgetColumn,
            description: descriptionColumn,
          })
          .select("id")
          .single();

        if (baseInsert.error || !baseInsert.data?.id) {
          console.error("Booking storage failed.");
          return NextResponse.json(
            { error: "Booking could not be saved." },
            { status: 500 }
          );
        }
        insertedId = baseInsert.data.id;
      } else {
        insertedId = extendedInsert.data.id;
      }
    } else {
      insertedId = await storeLocalBooking({
        bookingReference,
        name: payload.customer.name,
        business: payload.customer.business,
        email: payload.customer.email,
        whatsapp: payload.customer.whatsapp,
        service: serviceColumn,
        budget: budgetColumn,
        description: descriptionColumn,
        estimatedTotal: updatedEstimatedTotal,
        serviceEstimateTotal,
        additionalAmount,
        lines: estimate.lines,
        emailStatus: "pending",
        createdAtIso,
      });
    }

    /* Email delivery via Resend (never fails the booking once saved) */
    const { emailStatus } = await sendBookingEmails(pdfData, pdfBytes, {
      sendAdmin: true,
    });

    if (useSupabase && insertedId) {
      await supabase!
        .from("leads")
        .update({ email_status: emailStatus })
        .eq("id", insertedId)
        .then(() => null, () => null);
    }

    return NextResponse.json(
      {
        success: true,
        id: insertedId,
        bookingReference,
        createdAt: createdAtIso,
        estimatedTotal: updatedEstimatedTotal,
        serviceEstimateTotal,
        additionalAmount,
        currency: CURRENCY,
        lines: estimate.lines,
        emailStatus,
        pdfToken,
        storage: useSupabase ? "supabase" : "local",
      },
      { status: 201 }
    );
  } catch {
    return NextResponse.json(
      { error: "Unexpected server error." },
      { status: 500 }
    );
  }
}
