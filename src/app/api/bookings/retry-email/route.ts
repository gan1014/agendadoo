import { NextRequest, NextResponse } from "next/server";

import { getAdminClient } from "@/lib/supabase";
import { generateQuotationPdf, verifyPdfToken } from "@/lib/booking-pdf";
import { sendBookingEmails } from "@/lib/booking-email";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json().catch(() => null)) as {
      token?: string;
      leadId?: string;
    } | null;

    if (!body?.token || typeof body.token !== "string") {
      return NextResponse.json(
        { error: "Missing booking token." },
        { status: 400 }
      );
    }

    const pdfData = verifyPdfToken(body.token);
    if (!pdfData) {
      return NextResponse.json(
        { error: "Invalid or expired booking token." },
        { status: 403 }
      );
    }

    const supabase = getAdminClient();

    // Prevent duplicate email sends if already accepted
    if (supabase && body.leadId) {
      const { data: existing } = await supabase
        .from("leads")
        .select("email_status")
        .eq("id", body.leadId)
        .maybeSingle();

      if (existing?.email_status === "accepted" || existing?.email_status === "sent") {
        return NextResponse.json({ emailStatus: existing.email_status }, { status: 200 });
      }
    }

    let pdfBytes: Uint8Array | null = null;
    try {
      pdfBytes = await generateQuotationPdf(pdfData);
    } catch (err) {
      console.error("PDF generation failed during email retry:", err);
    }

    // Retry customer email only (do not spam admin on customer retry)
    const { emailStatus, emailError } = await sendBookingEmails(pdfData, pdfBytes, {
      sendAdmin: false,
    });

    if (supabase && body.leadId) {
      await supabase
        .from("leads")
        .update({ email_status: emailStatus })
        .eq("id", body.leadId)
        .then(() => null, () => null);
    }

    return NextResponse.json(
      {
        emailStatus,
        ...(emailStatus === "failed" && emailError
          ? { error: "Email service could not deliver to this address right now." }
          : {}),
      },
      { status: 200 }
    );
  } catch {
    return NextResponse.json(
      { error: "Unable to retry email delivery." },
      { status: 500 }
    );
  }
}
