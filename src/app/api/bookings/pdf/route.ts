import { NextRequest, NextResponse } from "next/server";

import { generateQuotationPdf, verifyPdfToken } from "@/lib/booking-pdf";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json().catch(() => null)) as {
      token?: string;
    } | null;

    if (!body?.token || typeof body.token !== "string") {
      return NextResponse.json(
        { error: "Missing quotation token." },
        { status: 400 }
      );
    }

    const data = verifyPdfDataFromToken(body.token);
    if (!data) {
      return NextResponse.json(
        { error: "Invalid or expired quotation token." },
        { status: 403 }
      );
    }

    const pdfBytes = await generateQuotationPdf(data);

    return new NextResponse(Buffer.from(pdfBytes), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="AGENDADO-Quotation-${data.bookingReference}.pdf"`,
        "Cache-Control": "no-store",
      },
    });
  } catch {
    return NextResponse.json(
      { error: "Unable to generate quotation PDF." },
      { status: 500 }
    );
  }
}

function verifyPdfDataFromToken(token: string) {
  return verifyPdfToken(token);
}
