import "server-only";

import { createHmac, timingSafeEqual } from "node:crypto";
import { promises as fs } from "node:fs";
import path from "node:path";
import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from "pdf-lib";

import {
  ADDITIONAL_CHARGES_POLICY,
  CURRENCY,
  ESTIMATE_CONFIRMATION_NOTE,
  QUOTATION_DISCLAIMER,
  THIRD_PARTY_CHARGES_POLICY,
  type CalculatedServiceLine,
} from "@/lib/booking-catalog";

export interface QuotationPdfData {
  bookingReference: string;
  createdAtIso: string;
  customer: {
    name: string;
    business?: string;
    email: string;
    whatsapp: string;
    additionalNotes?: string;
    clientBudget?: string;
  };
  lines: CalculatedServiceLine[];
  estimatedTotal: number;
  serviceEstimateTotal?: number;
  additionalAmount?: number;
}

function getSigningSecret(): string {
  return (
    process.env.RATE_LIMIT_SECRET ||
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    "agendado-local-pdf-signing-key"
  );
}

export function signPdfData(data: QuotationPdfData): string {
  const payload = Buffer.from(JSON.stringify(data), "utf8").toString("base64url");
  const sig = createHmac("sha256", getSigningSecret())
    .update(payload)
    .digest("base64url");
  return `${payload}.${sig}`;
}

export function verifyPdfToken(token: string): QuotationPdfData | null {
  const dot = token.indexOf(".");
  if (dot === -1) return null;

  const payload = token.slice(0, dot);
  const sig = token.slice(dot + 1);
  if (!payload || !sig) return null;

  const expectedSig = createHmac("sha256", getSigningSecret())
    .update(payload)
    .digest("base64url");

  const sigBuf = Buffer.from(sig, "utf8");
  const expectedBuf = Buffer.from(expectedSig, "utf8");
  if (sigBuf.length !== expectedBuf.length) return null;
  if (!timingSafeEqual(sigBuf, expectedBuf)) return null;

  try {
    const parsed = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    if (!parsed?.bookingReference || !Array.isArray(parsed?.lines)) return null;
    return parsed as QuotationPdfData;
  } catch {
    return null;
  }
}

/**
 * Standard Helvetica uses WinAnsi encoding which cannot encode the ₹ symbol
 * or arbitrary Unicode/emojis. Normalize to safe ASCII/WinAnsi for PDF output.
 */
function toPdfSafeText(text: string): string {
  return text
    .replace(/\u20B9/g, "Rs. ")
    .replace(/[\u2013\u2014]/g, "-")
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/\u2022/g, "*")
    .replace(/[^\x20-\x7E\xA0-\xFF\n]/g, "");
}

function formatPdfInr(amount: number): string {
  const formatted = new Intl.NumberFormat("en-IN", {
    maximumFractionDigits: 0,
  }).format(amount);
  return `INR ${formatted}`;
}

function wrapText(
  text: string,
  font: PDFFont,
  fontSize: number,
  maxWidth: number
): string[] {
  const safe = toPdfSafeText(text);
  const normalized = safe.replace(/\r?\n/g, " \n ");
  const words = normalized.split(" ");
  const lines: string[] = [];
  let current = "";

  for (const word of words) {
    if (word === "\n") {
      lines.push(current);
      current = "";
      continue;
    }
    const candidate = current ? `${current} ${word}` : word;
    if (font.widthOfTextAtSize(candidate, fontSize) <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines.length ? lines : [""];
}

export async function generateQuotationPdf(
  data: QuotationPdfData
): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  doc.setTitle(`AGENDADO Estimated Quotation - ${data.bookingReference}`);
  doc.setAuthor("AGENDADO");
  doc.setSubject("Initial Project Quotation Estimate (Not an Invoice)");

  const fontRegular = await doc.embedFont(StandardFonts.Helvetica);
  const fontBold = await doc.embedFont(StandardFonts.HelveticaBold);

  const pageWidth = 595.28; // A4
  const pageHeight = 841.89;
  const margin = 44;
  const contentWidth = pageWidth - margin * 2;

  const dark = rgb(0.102, 0.102, 0.102); // #1A1A1A
  const cardBg = rgb(0.975, 0.985, 0.93);
  const lime = rgb(0.863, 0.996, 0.314); // #DCFE50
  const wine = rgb(0.29, 0.09, 0.173); // #4A172C
  const muted = rgb(0.38, 0.38, 0.38);
  const border = rgb(0.85, 0.86, 0.82);
  const paper = rgb(0.984, 0.996, 0.922);

  let page: PDFPage = doc.addPage([pageWidth, pageHeight]);
  let y = pageHeight - margin;

  const ensureSpace = (needed: number) => {
    if (y - needed < margin + 30) {
      page = doc.addPage([pageWidth, pageHeight]);
      y = pageHeight - margin;
    }
  };

  // Top Header Banner
  const headerH = 92;
  page.drawRectangle({
    x: margin,
    y: y - headerH,
    width: contentWidth,
    height: headerH,
    color: dark,
  });

  page.drawRectangle({
    x: margin,
    y: y - headerH,
    width: contentWidth,
    height: 5,
    color: lime,
  });

  // Embed official AGENDADO logo (1:1 aspect ratio)
  let textStartX = margin + 22;
  try {
    const logoPath = path.join(process.cwd(), "public", "logo.jpeg");
    const logoBytes = await fs.readFile(logoPath);
    const logoImage = await doc.embedJpg(logoBytes);
    const logoSize = 52;
    page.drawImage(logoImage, {
      x: margin + 18,
      y: y - 70,
      width: logoSize,
      height: logoSize,
    });
    textStartX = margin + 82;
  } catch {
    // Graceful fallback to text-only header if logo file is unavailable
  }

  page.drawText("AGENDADO", {
    x: textStartX,
    y: y - 40,
    size: 22,
    font: fontBold,
    color: paper,
  });

  page.drawText("DIGITAL GROWTH & AUTOMATION STUDIO", {
    x: textStartX,
    y: y - 58,
    size: 8.5,
    font: fontBold,
    color: lime,
  });

  const badgeText = "INITIAL ESTIMATE (INR)";
  const badgeWidth = fontBold.widthOfTextAtSize(badgeText, 9) + 20;
  page.drawRectangle({
    x: pageWidth - margin - badgeWidth - 20,
    y: y - 42,
    width: badgeWidth,
    height: 22,
    color: lime,
  });
  page.drawText(badgeText, {
    x: pageWidth - margin - badgeWidth - 10,
    y: y - 35,
    size: 9,
    font: fontBold,
    color: dark,
  });

  const formattedDate = new Date(data.createdAtIso).toLocaleDateString("en-IN", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
  const refLabel = toPdfSafeText(
    `Ref: ${data.bookingReference}  |  Date: ${formattedDate}`
  );
  const refW = fontRegular.widthOfTextAtSize(refLabel, 9);
  page.drawText(refLabel, {
    x: pageWidth - margin - refW - 20,
    y: y - 62,
    size: 9,
    font: fontRegular,
    color: paper,
  });

  y -= headerH + 20;

  // Customer Information Box
  const hasBusiness = Boolean(data.customer.business);
  const hasBudget = Boolean(data.customer.clientBudget);
  const custBoxH = 76 + (hasBusiness ? 15 : 0) + (hasBudget ? 15 : 0);
  page.drawRectangle({
    x: margin,
    y: y - custBoxH,
    width: contentWidth,
    height: custBoxH,
    color: cardBg,
    borderColor: border,
    borderWidth: 1,
  });

  page.drawText("PREPARED FOR", {
    x: margin + 16,
    y: y - 20,
    size: 8.5,
    font: fontBold,
    color: wine,
  });

  page.drawText(toPdfSafeText(data.customer.name), {
    x: margin + 16,
    y: y - 38,
    size: 13,
    font: fontBold,
    color: dark,
  });

  let infoY = y - 54;
  if (data.customer.business) {
    page.drawText(toPdfSafeText(`Business: ${data.customer.business}`), {
      x: margin + 16,
      y: infoY,
      size: 9.5,
      font: fontRegular,
      color: muted,
    });
    infoY -= 15;
  }

  page.drawText(
    toPdfSafeText(
      `Email: ${data.customer.email}   |   WhatsApp: ${data.customer.whatsapp}`
    ),
    {
      x: margin + 16,
      y: infoY,
      size: 9.5,
      font: fontRegular,
      color: muted,
    }
  );

  if (data.customer.clientBudget) {
    infoY -= 15;
    page.drawText(
      toPdfSafeText(`Client Expected Budget: ${data.customer.clientBudget} (Target)`),
      {
        x: margin + 16,
        y: infoY,
        size: 9.5,
        font: fontBold,
        color: wine,
      }
    );
  }

  y -= custBoxH + 20;

  // Services Heading
  page.drawText(`SELECTED SERVICES & PACKAGE INCLUSIONS (CURRENCY: ${CURRENCY})`, {
    x: margin,
    y,
    size: 9.5,
    font: fontBold,
    color: wine,
  });
  y -= 10;

  page.drawLine({
    start: { x: margin, y },
    end: { x: pageWidth - margin, y },
    thickness: 1,
    color: dark,
  });
  y -= 18;

  // Each Service Line
  for (const line of data.lines) {
    const detailLines: string[] = [
      `Package: ${toPdfSafeText(line.packageLabel)} (${
        line.packageDelta > 0 ? `+${formatPdfInr(line.packageDelta)}` : "Included"
      })`,
      `Scope / Quantity: ${toPdfSafeText(line.quantityLabel)}${
        line.quantityDelta > 0 ? ` (+${formatPdfInr(line.quantityDelta)})` : ""
      }`,
      `Expected Timeline: ${toPdfSafeText(line.timeline)}`,
    ];

    if (line.includedFeatures && line.includedFeatures.length > 0) {
      detailLines.push(
        ...wrapText(
          `Package Includes: ${line.includedFeatures.join(", ")}`,
          fontRegular,
          9,
          contentWidth - 24
        )
      );
    }

    if (line.features.length > 0) {
      const featText = line.features
        .map(
          (f) =>
            `${f.label}${f.priceDelta > 0 ? ` (+${formatPdfInr(f.priceDelta)})` : " (Included)"}`
        )
        .join(", ");
      detailLines.push(
        ...wrapText(`Selected Add-ons: ${featText}`, fontRegular, 9, contentWidth - 24)
      );
    }

    if (line.description) {
      detailLines.push(
        ...wrapText(`Project Notes: ${line.description}`, fontRegular, 9, contentWidth - 24)
      );
    }

    if (line.specialRequirements) {
      detailLines.push(
        ...wrapText(
          `Additional Requirements: ${line.specialRequirements}`,
          fontRegular,
          9,
          contentWidth - 24
        )
      );
    }

    const blockHeight = 26 + detailLines.length * 13 + 14;
    ensureSpace(blockHeight);

    page.drawText(toPdfSafeText(line.title), {
      x: margin,
      y,
      size: 12,
      font: fontBold,
      color: dark,
    });

    const startPriceText = toPdfSafeText(
      `Base ${formatPdfInr(line.startingPrice)} | Est. ${formatPdfInr(line.subtotal)}${
        line.priceSuffix ? ` ${line.priceSuffix}` : ""
      }`
    );
    const priceW = fontBold.widthOfTextAtSize(startPriceText, 10);
    page.drawText(startPriceText, {
      x: pageWidth - margin - priceW,
      y,
      size: 10,
      font: fontBold,
      color: dark,
    });

    y -= 17;

    for (const dLine of detailLines) {
      page.drawText(dLine, {
        x: margin + 10,
        y,
        size: 9,
        font: fontRegular,
        color: muted,
      });
      y -= 13;
    }

    y -= 6;
    page.drawLine({
      start: { x: margin, y },
      end: { x: pageWidth - margin, y },
      thickness: 0.5,
      color: border,
    });
    y -= 15;
  }

  // Additional Customer Notes
  if (data.customer.additionalNotes) {
    const noteLines = wrapText(
      data.customer.additionalNotes,
      fontRegular,
      9.5,
      contentWidth - 20
    );
    ensureSpace(36 + noteLines.length * 13);
    page.drawText("ADDITIONAL PROJECT INFORMATION", {
      x: margin,
      y,
      size: 9,
      font: fontBold,
      color: wine,
    });
    y -= 15;
    for (const nLine of noteLines) {
      page.drawText(nLine, {
        x: margin + 10,
        y,
        size: 9.5,
        font: fontRegular,
        color: dark,
      });
      y -= 13;
    }
    y -= 12;
  }

  const additionalAmount =
    typeof data.additionalAmount === "number" && data.additionalAmount > 0
      ? data.additionalAmount
      : 0;
  const serviceEstimateTotal =
    typeof data.serviceEstimateTotal === "number"
      ? data.serviceEstimateTotal
      : Math.max(0, data.estimatedTotal - additionalAmount);

  // Estimated Total Box
  ensureSpace(additionalAmount > 0 ? 200 : 165);

  if (additionalAmount > 0) {
    page.drawText(
      toPdfSafeText(
        `Service Estimate: ${formatPdfInr(serviceEstimateTotal)}   +   Customer Additional Amount: ${formatPdfInr(additionalAmount)}`
      ),
      {
        x: margin + 4,
        y,
        size: 9.5,
        font: fontBold,
        color: wine,
      }
    );
    y -= 16;
  }

  const totalBoxH = 58;
  page.drawRectangle({
    x: margin,
    y: y - totalBoxH,
    width: contentWidth,
    height: totalBoxH,
    color: dark,
  });

  page.drawText(
    additionalAmount > 0
      ? "UPDATED ESTIMATED TOTAL (INR)"
      : "ESTIMATED STARTING TOTAL (INR)",
    {
      x: margin + 18,
      y: y - 24,
      size: 10,
      font: fontBold,
      color: lime,
    }
  );

  page.drawText(
    toPdfSafeText(
      additionalAmount > 0
        ? "Customer additional amount included. Final price confirmed before work."
        : ESTIMATE_CONFIRMATION_NOTE.slice(0, 74) + "..."
    ),
    {
      x: margin + 18,
      y: y - 40,
      size: 8,
      font: fontRegular,
      color: paper,
    }
  );

  const totalText = formatPdfInr(data.estimatedTotal);
  const totalW = fontBold.widthOfTextAtSize(totalText, 19);
  page.drawText(totalText, {
    x: pageWidth - margin - totalW - 18,
    y: y - 35,
    size: 19,
    font: fontBold,
    color: lime,
  });

  y -= totalBoxH + 16;

  // Additional Charges Policy & Disclaimer Box
  const policyTextLines = [
    ...wrapText(QUOTATION_DISCLAIMER, fontRegular, 8.5, contentWidth - 24),
    "",
    ...wrapText(ADDITIONAL_CHARGES_POLICY, fontRegular, 8.5, contentWidth - 24),
    "",
    ...wrapText(THIRD_PARTY_CHARGES_POLICY, fontRegular, 8.5, contentWidth - 24),
  ];
  const discH = 26 + policyTextLines.length * 11.5;
  ensureSpace(discH + 40);

  page.drawRectangle({
    x: margin,
    y: y - discH,
    width: contentWidth,
    height: discH,
    color: cardBg,
    borderColor: border,
    borderWidth: 1,
  });

  page.drawText("IMPORTANT QUOTATION & ADDITIONAL CHARGES POLICY", {
    x: margin + 12,
    y: y - 15,
    size: 8.5,
    font: fontBold,
    color: wine,
  });

  let dy = y - 29;
  for (const dl of policyTextLines) {
    if (dl) {
      page.drawText(dl, {
        x: margin + 12,
        y: dy,
        size: 8.5,
        font: fontRegular,
        color: muted,
      });
    }
    dy -= 11.5;
  }

  y -= discH + 16;

  // Contact footer if configured
  const contactParts: string[] = ["AGENDADO - Digital Growth & Automation Studio"];
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  const contactEmail =
    process.env.NEXT_PUBLIC_CONTACT_EMAIL?.trim() || "madebyagendado@gmail.com";
  const whatsappNum = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER?.trim();

  if (siteUrl) contactParts.push(`Web: ${siteUrl}`);
  if (contactEmail) contactParts.push(`Email: ${contactEmail}`);
  if (whatsappNum) contactParts.push(`WhatsApp: +${whatsappNum.replace(/\D/g, "")}`);

  ensureSpace(24);
  page.drawText(toPdfSafeText(contactParts.join("  |  ")), {
    x: margin,
    y,
    size: 8,
    font: fontRegular,
    color: muted,
  });

  return doc.save();
}
