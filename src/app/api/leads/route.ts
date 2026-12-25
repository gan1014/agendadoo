import { NextRequest, NextResponse } from "next/server";
import { createHmac, randomUUID } from "node:crypto";
import { promises as fs } from "node:fs";
import path from "node:path";
import { Resend } from "resend";

import { getAdminClient } from "@/lib/supabase";
import { leadSchema } from "@/lib/lead-schema";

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

/* ── Local demo-mode storage (.data/leads.json) ──────────────── */

async function storeLocalLead(
  lead: ReturnType<typeof leadSchema.parse>
) {
  const directory = path.join(process.cwd(), ".data");
  const file = path.join(directory, "leads.json");

  let records: unknown[] = [];

  try {
    records = JSON.parse(await fs.readFile(file, "utf8"));
    if (!Array.isArray(records)) records = [];
  } catch {
    records = [];
  }

  records.push({
    id: randomUUID(),
    name: lead.name,
    business_name: lead.business || null,
    email: lead.email,
    whatsapp: lead.whatsapp,
    service: lead.service,
    budget: lead.budget,
    description: lead.description,
    status: "new",
    created_at: new Date().toISOString(),
    storage: "local-fallback",
  });

  await fs.mkdir(directory, { recursive: true });
  await fs.writeFile(file, JSON.stringify(records, null, 2), "utf8");
}

/* ── Route ────────────────────────────────────────────────────── */

export async function POST(request: NextRequest) {
  try {
    /* Origin enforcement.
       - With NEXT_PUBLIC_SITE_URL configured: strict origin check.
       - In development without it: relaxed so localhost and the
         preview proxy both work.
       - In production without it: the request must match the
         server's own origin. */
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

      if (requestOrigin !== expectedOrigin) {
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
      !request.headers
        .get("content-type")
        ?.includes("application/json")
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
        { error: "Enquiries are unavailable." },
        { status: 503 }
      );
    }

    /* Fingerprint for rate limiting */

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
      const { data: allowed, error: limitError } =
        await supabase!.rpc("allow_lead_request", {
          p_key: fingerprint,
        });

      if (limitError) {
        return NextResponse.json(
          { error: "Please try again later." },
          { status: 503 }
        );
      }

      if (!allowed) {
        return NextResponse.json(
          { error: "Too many requests." },
          {
            status: 429,
            headers: { "Retry-After": "900" },
          }
        );
      }
    } else if (!localAllows(fingerprint)) {
      return NextResponse.json(
        { error: "Too many requests." },
        {
          status: 429,
          headers: { "Retry-After": "900" },
        }
      );
    }

    /* Bounded body read (20 KB cap) */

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

    /* Server-side validation (also rejects honeypot fills) */

    const result = leadSchema.safeParse(json);

    if (!result.success) {
      return NextResponse.json(
        { error: "Check your enquiry details." },
        { status: 422 }
      );
    }

    const lead = result.data;

    /* Storage — success is only reported after a real write */

    let insertedId: string | undefined;

    if (useSupabase) {
      const duplicateCutoff = new Date(
        Date.now() - 15 * 60 * 1000
      ).toISOString();

      const { data: existingLead, error: duplicateCheckError } =
        await supabase!
          .from("leads")
          .select("id")
          .eq("email", lead.email)
          .eq("service", lead.service)
          .eq("description", lead.description)
          .gte("created_at", duplicateCutoff)
          .limit(1);

      if (duplicateCheckError) {
        console.error("Duplicate lead check failed.");

        return NextResponse.json(
          { error: "Enquiry could not be saved." },
          { status: 500 }
        );
      }

      if (existingLead && existingLead.length > 0) {
        return NextResponse.json(
          {
            error:
              "This enquiry has already been received. We will be in touch soon.",
          },
          { status: 409 }
        );
      }

      const { data: insertedLead, error } = await supabase!
        .from("leads")
        .insert({
          name: lead.name,
          business_name: lead.business || null,
          email: lead.email,
          whatsapp: lead.whatsapp,
          service: lead.service,
          budget: lead.budget,
          description: lead.description,
        })
        .select("id")
        .single();

      if (error || !insertedLead?.id) {
        console.error("Lead storage failed.");

        return NextResponse.json(
          { error: "Enquiry could not be saved." },
          { status: 500 }
        );
      }

      insertedId = insertedLead.id;
    } else {
      try {
        await storeLocalLead(lead);
      } catch {
        console.error("Local lead storage failed.");

        return NextResponse.json(
          { error: "Enquiry could not be saved." },
          { status: 500 }
        );
      }
    }

    /* Optional email notification (failure never fails the request
       once the enquiry is stored) */

    const apiKey = process.env.RESEND_API_KEY;
    const from = process.env.RESEND_FROM;
    const to = process.env.LEAD_NOTIFICATION_EMAIL;

    if (apiKey && from && to) {
      try {
        const resend = new Resend(apiKey);

        const notification = await resend.emails.send({
          from,
          to,
          replyTo: lead.email,
          subject: `New AGENDADO enquiry — ${lead.service}`,
          text: [
            `Name: ${lead.name}`,
            `Business: ${lead.business || "Not supplied"}`,
            `Email: ${lead.email}`,
            `WhatsApp: ${lead.whatsapp}`,
            `Service: ${lead.service}`,
            `Budget: ${lead.budget}`,
            "",
            "Project description:",
            lead.description,
          ].join("\n"),
        });

        if (notification.error) {
          console.error("Lead notification was not delivered.");
        }
      } catch {
        console.error("Lead notification failed.");
      }
    }

    return NextResponse.json(
      {
        success: true,
        ...(insertedId ? { id: insertedId } : {}),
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
