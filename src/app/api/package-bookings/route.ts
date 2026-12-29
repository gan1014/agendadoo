import { NextRequest, NextResponse } from "next/server";
import { createHmac, randomBytes, randomUUID } from "node:crypto";
import { promises as fs } from "node:fs";
import path from "node:path";
import { Resend } from "resend";

import { getAdminClient } from "@/lib/supabase";
import { packageBookingSchema } from "@/lib/package-booking-schema";
import { EXCLUSIVE_OFFERS, PRICING_PACKAGES } from "@/lib/pricing-offers";

export const runtime = "nodejs";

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

async function storeLocalPackageBooking(record: {
  bookingReference: string;
  name: string;
  business: string;
  email: string;
  whatsapp: string;
  service: string;
  budget: string;
  description: string;
  estimatedTotal: number;
  bookingDetails: unknown;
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
    business_name: record.business,
    email: record.email,
    whatsapp: record.whatsapp,
    service: record.service,
    budget: record.budget,
    description: record.description,
    estimated_total: record.estimatedTotal,
    currency: "INR",
    booking_details: record.bookingDetails,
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
            /^https?:\/\/(localhost|127\.0\.0\.1|10\.\d+\.\d+\.\d+|192\.168\.\d+\.\d+|172\.(1[6-9]|2\d|3[01])\.\d+\.\d+)(:\d+)?$/i.test(
              requestOrigin
            )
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
      if (size > 20000) {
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

    const parsed = packageBookingSchema.safeParse(json);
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

    const data = parsed.data;
    const pkg =
      data.itemKind === "package"
        ? PRICING_PACKAGES.find((p) => p.id === data.itemId)
        : undefined;
    const offer =
      data.itemKind === "offer"
        ? EXCLUSIVE_OFFERS.find((o) => o.id === data.itemId)
        : undefined;

    const itemName = pkg ? pkg.name : offer?.title;
    const itemPrice = pkg ? pkg.price : offer?.price;
    const priceLabel = pkg
      ? `${pkg.priceDisplay} ${pkg.billingLabel}`
      : offer?.priceDisplay;
    const deliverables = pkg ? pkg.deliverables : offer?.deliverables || [];

    if (!itemName || itemPrice === undefined || !priceLabel) {
      return NextResponse.json(
        { error: "Selected package or offer was not found." },
        { status: 422 }
      );
    }

    const bookingReference = generateBookingReference();
    const createdAtIso = new Date().toISOString();
    const serviceColumn = `${data.itemKind}:${data.itemId}`;
    const budgetColumn = `${priceLabel} (${bookingReference})`.slice(0, 160);
    const descriptionColumn = [
      `Booking Reference: ${bookingReference}`,
      `Type: ${data.itemKind === "offer" ? "Exclusive Offer" : "Monthly Package"}`,
      `Selected: ${itemName} (${priceLabel})`,
      `Business Category: ${data.businessCategory}`,
      ...(deliverables.length > 0
        ? [`Included: ${deliverables.join(", ")}`]
        : []),
      ...(data.additionalRequirements
        ? [`Additional Requirements: ${data.additionalRequirements}`]
        : []),
    ]
      .join("\n")
      .slice(0, 4000);

    const bookingDetails = {
      kind: data.itemKind,
      id: data.itemId,
      name: itemName,
      price: itemPrice,
      priceLabel,
      businessCategory: data.businessCategory,
      deliverables,
    };

    let insertedId: string | undefined;

    if (useSupabase) {
      const duplicateCutoff = new Date(
        Date.now() - 15 * 60 * 1000
      ).toISOString();

      const { data: existingLead, error: duplicateCheckError } =
        await supabase!
          .from("leads")
          .select("id")
          .eq("email", data.email)
          .eq("service", serviceColumn)
          .gte("created_at", duplicateCutoff)
          .limit(1);

      if (duplicateCheckError) {
        console.error("Duplicate package booking check failed.");
        return NextResponse.json(
          { error: "Booking could not be saved." },
          { status: 500 }
        );
      }

      if (existingLead && existingLead.length > 0) {
        return NextResponse.json(
          {
            error:
              "A booking for this package was already submitted recently. We will be in touch soon.",
          },
          { status: 409 }
        );
      }

      const extendedInsert = await supabase!
        .from("leads")
        .insert({
          name: data.name,
          business_name: data.business,
          email: data.email,
          whatsapp: data.whatsapp,
          service: serviceColumn,
          budget: budgetColumn,
          description: descriptionColumn,
          booking_reference: bookingReference,
          booking_details: bookingDetails,
          estimated_total: itemPrice,
          currency: "INR",
          email_status: "pending",
        })
        .select("id")
        .single();

      if (extendedInsert.error) {
        const baseInsert = await supabase!
          .from("leads")
          .insert({
            name: data.name,
            business_name: data.business,
            email: data.email,
            whatsapp: data.whatsapp,
            service: serviceColumn,
            budget: budgetColumn,
            description: descriptionColumn,
          })
          .select("id")
          .single();

        if (baseInsert.error || !baseInsert.data?.id) {
          console.error("Package booking storage failed.");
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
      insertedId = await storeLocalPackageBooking({
        bookingReference,
        name: data.name,
        business: data.business,
        email: data.email,
        whatsapp: data.whatsapp,
        service: serviceColumn,
        budget: budgetColumn,
        description: descriptionColumn,
        estimatedTotal: itemPrice,
        bookingDetails,
        createdAtIso,
      });
    }

    const apiKey = process.env.RESEND_API_KEY;
    const from = process.env.RESEND_FROM;
    const to = process.env.LEAD_NOTIFICATION_EMAIL;
    let emailStatus: "sent" | "failed" | "not_configured" = "not_configured";

    if (apiKey && from && to) {
      try {
        const resend = new Resend(apiKey);
        const notification = await resend.emails.send({
          from,
          to,
          replyTo: data.email,
          subject: `New AGENDADO Booking — ${itemName} (${bookingReference})`,
          text: [
            `Booking Reference: ${bookingReference}`,
            `Package / Offer: ${itemName} (${priceLabel})`,
            `Customer Name: ${data.name}`,
            `Business Name: ${data.business}`,
            `Business Category: ${data.businessCategory}`,
            `WhatsApp: ${data.whatsapp}`,
            `Email: ${data.email}`,
            "",
            "Additional Requirements:",
            data.additionalRequirements || "None specified",
          ].join("\n"),
        });

        emailStatus = notification.error ? "failed" : "sent";
      } catch {
        emailStatus = "failed";
      }
    }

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
        itemName,
        priceLabel,
        createdAt: createdAtIso,
        emailStatus,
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
