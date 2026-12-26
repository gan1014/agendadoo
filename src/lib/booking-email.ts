import "server-only";

import { promises as fs } from "node:fs";
import path from "node:path";
import { Resend } from "resend";

import {
  ADDITIONAL_CHARGES_POLICY,
  CURRENCY,
  ESTIMATE_CONFIRMATION_NOTE,
  formatPrice,
  QUOTATION_DISCLAIMER,
  THIRD_PARTY_CHARGES_POLICY,
} from "@/lib/booking-catalog";
import type { QuotationPdfData } from "@/lib/booking-pdf";

export type EmailDeliveryStatus = "accepted" | "failed" | "not_configured";

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function buildCustomerEmailHtml(
  data: QuotationPdfData,
  logoSrc = "cid:agendado-logo"
): string {
  const safeName = escapeHtml(data.customer.name);
  const safeRef = escapeHtml(data.bookingReference);
  const contactEmail =
    process.env.NEXT_PUBLIC_CONTACT_EMAIL?.trim() || "madebyagendado@gmail.com";
  const whatsappNum = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER?.trim();
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim();

  const rows = data.lines
    .map(
      (line) => `
      <tr>
        <td style="padding:12px 0;border-bottom:1px solid #e5e7eb;vertical-align:top;">
          <strong style="color:#1a1a1a;font-size:15px;">${escapeHtml(line.title)}</strong><br/>
          <span style="color:#52525b;font-size:13px;">
            ${escapeHtml(line.packageLabel)} &bull; ${escapeHtml(line.quantityLabel)} &bull; ${escapeHtml(line.timeline)}
          </span>
          ${
            line.features.length
              ? `<br/><span style="color:#52525b;font-size:12px;">Add-ons: ${escapeHtml(line.features.map((f) => f.label).join(", "))}</span>`
              : ""
          }
        </td>
        <td style="padding:12px 0 12px 12px;border-bottom:1px solid #e5e7eb;text-align:right;vertical-align:top;font-weight:700;color:#1a1a1a;white-space:nowrap;">
          ${escapeHtml(formatPrice(line.subtotal))}${escapeHtml(line.priceSuffix)}
        </td>
      </tr>`
    )
    .join("");

  const contactFooterLines: string[] = [
    `Email: <a href="mailto:${escapeHtml(contactEmail)}" style="color:#1a1a1a;font-weight:600;text-decoration:underline;">${escapeHtml(contactEmail)}</a>`,
  ];
  if (whatsappNum) {
    contactFooterLines.push(`WhatsApp: +${escapeHtml(whatsappNum.replace(/\D/g, ""))}`);
  }
  if (siteUrl) contactFooterLines.push(`Web: ${escapeHtml(siteUrl)}`);

  return `
  <!DOCTYPE html>
  <html lang="en">
  <head>
    <meta charset="utf-8"/>
    <meta name="viewport" content="width=device-width,initial-scale=1.0"/>
    <title>Thank You! We've Received Your Booking - AGENDADO</title>
  </head>
  <body style="margin:0;padding:0;background-color:#fbfeeb;font-family:Arial,Helvetica,sans-serif;color:#1a1a1a;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#fbfeeb;padding:24px 12px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:600px;background-color:#ffffff;border-radius:16px;overflow:hidden;border:1px solid #e5e7db;">
            <tr>
              <td style="background-color:#1a1a1a;padding:24px;border-bottom:4px solid #dcfe50;">
                <table role="presentation" cellspacing="0" cellpadding="0">
                  <tr>
                    <td style="vertical-align:middle;padding-right:14px;">
                      <img src="${escapeHtml(logoSrc)}" alt="AGENDADO — Digital Growth &amp; Automation Studio" width="46" height="46" style="display:block;width:46px;height:46px;border-radius:10px;border:1px solid #3f3f46;color:#dcfe50;font-weight:800;font-size:12px;" />
                    </td>
                    <td style="vertical-align:middle;">
                      <div style="color:#fbfeeb;font-size:20px;font-weight:800;letter-spacing:-0.03em;">AGENDADO</div>
                      <div style="color:#dcfe50;font-size:11px;font-weight:700;letter-spacing:0.1em;margin-top:3px;">
                        DIGITAL GROWTH &amp; AUTOMATION STUDIO
                      </div>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>
            <tr>
              <td style="padding:24px;">
                <p style="margin:0 0 14px;font-size:15px;line-height:1.6;">Hi ${safeName},</p>
                <p style="margin:0 0 14px;font-size:15px;line-height:1.6;">Thank you for choosing AGENDADO!</p>
                <p style="margin:0 0 16px;font-size:15px;line-height:1.6;color:#3f3f46;">
                  We&apos;ve received your booking successfully. Our team will review your requirements and get in touch with you soon to discuss your project and share the final pricing.
                </p>

                <div style="background-color:#1a1a1a;color:#fbfeeb;border-radius:10px;padding:14px 16px;margin:16px 0;">
                  <div style="font-size:11px;color:#dcfe50;font-weight:700;letter-spacing:0.08em;">YOUR BOOKING ID</div>
                  <div style="font-size:18px;font-weight:800;margin-top:2px;">${safeRef}</div>
                </div>

                <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border-collapse:collapse;margin:16px 0;">
                  ${rows}
                  ${
                    data.additionalAmount && data.additionalAmount > 0
                      ? `<tr>
                    <td style="padding:10px 0 4px;font-size:13.5px;color:#52525b;">
                      Service Estimate (${CURRENCY})
                    </td>
                    <td style="padding:10px 0 4px;text-align:right;font-weight:700;font-size:14px;color:#1a1a1a;white-space:nowrap;">
                      ${escapeHtml(formatPrice(data.serviceEstimateTotal ?? data.estimatedTotal - data.additionalAmount))}
                    </td>
                  </tr>
                  <tr>
                    <td style="padding:4px 0;font-size:13.5px;color:#4a172c;">
                      Customer Additional Amount (Optional)
                    </td>
                    <td style="padding:4px 0;text-align:right;font-weight:700;font-size:14px;color:#4a172c;white-space:nowrap;">
                      +${escapeHtml(formatPrice(data.additionalAmount))}
                    </td>
                  </tr>`
                      : ""
                  }
                  <tr>
                    <td style="padding:16px 0 4px;font-weight:700;font-size:15px;">
                      ${data.additionalAmount && data.additionalAmount > 0 ? `Updated Estimated Total (${CURRENCY})` : `Estimated Starting Total (${CURRENCY})`}
                    </td>
                    <td style="padding:16px 0 4px;text-align:right;font-weight:800;font-size:19px;color:#1a1a1a;white-space:nowrap;">
                      ${escapeHtml(formatPrice(data.estimatedTotal))}
                    </td>
                  </tr>
                  ${
                    data.customer.clientBudget
                      ? `<tr>
                    <td style="padding:6px 0 4px;font-size:13px;color:#52525b;">
                      Your Expected Budget (Target)
                    </td>
                    <td style="padding:6px 0 4px;text-align:right;font-weight:700;font-size:14px;color:#4a172c;white-space:nowrap;">
                      ${escapeHtml(data.customer.clientBudget)}
                    </td>
                  </tr>`
                      : ""
                  }
                </table>

                <p style="margin:14px 0;font-size:14px;line-height:1.6;color:#1a1a1a;">
                  <strong>Your quotation is attached for your reference.</strong>
                </p>

                <div style="background-color:#f4f6ea;border-radius:10px;padding:14px 16px;margin:16px 0;font-size:12px;line-height:1.55;color:#52525b;">
                  <strong style="color:#1a1a1a;">Additional Requirements &amp; Charges Policy</strong><br/>
                  ${escapeHtml(ADDITIONAL_CHARGES_POLICY)}<br/><br/>
                  ${escapeHtml(THIRD_PARTY_CHARGES_POLICY)}<br/><br/>
                  ${escapeHtml(ESTIMATE_CONFIRMATION_NOTE)}
                </div>

                <p style="margin:16px 0 10px;font-size:14px;line-height:1.6;color:#3f3f46;">
                  Have any questions? Simply reply to this email. We&apos;re happy to help!
                </p>
                <p style="margin:0 0 16px;font-size:14px;line-height:1.6;color:#3f3f46;">
                  Looking forward to working with you.
                </p>
                <p style="margin:0;font-size:14px;line-height:1.6;color:#1a1a1a;">
                  Warm regards,<br/>
                  <strong>Team AGENDADO</strong><br/>
                  <span style="color:#52525b;font-size:13px;">Digital Growth &amp; Automation Studio</span>
                </p>

                ${
                  contactFooterLines.length > 0
                    ? `<p style="margin:18px 0 0;padding-top:14px;border-top:1px solid #e5e7eb;font-size:12px;color:#52525b;">${contactFooterLines.join(" &bull; ")}</p>`
                    : ""
                }
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
  </html>`;
}

export function buildCustomerEmailText(data: QuotationPdfData): string {
  const lines = [
    `Hi ${data.customer.name},`,
    "",
    "Thank you for choosing AGENDADO!",
    "",
    "We've received your booking successfully. Our team will review your requirements and get in touch with you soon to discuss your project and share the final pricing.",
    "",
    `Your Booking ID: ${data.bookingReference}`,
    `Estimated Starting Total (${CURRENCY}): ${formatPrice(data.estimatedTotal)}`,
    "",
    "Selected Services:",
    ...data.lines.map(
      (line) =>
        `- ${line.title} (${line.packageLabel}, ${line.quantityLabel}, ${line.timeline}) — Est. ${formatPrice(line.subtotal)}${line.priceSuffix}`
    ),
    "",
    "Your quotation is attached for your reference.",
    "",
    "Additional Requirements & Charges:",
    ADDITIONAL_CHARGES_POLICY,
    THIRD_PARTY_CHARGES_POLICY,
    QUOTATION_DISCLAIMER,
    "",
    "Have any questions? Simply reply to this email. We're happy to help!",
    "",
    "Looking forward to working with you.",
    "",
    "Warm regards,",
    "Team AGENDADO",
    "Digital Growth & Automation Studio",
    `Email: ${process.env.NEXT_PUBLIC_CONTACT_EMAIL?.trim() || "madebyagendado@gmail.com"}`,
  ];
  return lines.join("\n");
}

export function buildAdminEmailText(data: QuotationPdfData): string {
  const formattedDate = new Date(data.createdAtIso).toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  });

  const sections: string[] = [
    `NEW BOOKING RECEIVED — ${data.bookingReference}`,
    `Booking Date: ${formattedDate}`,
    "",
    "CUSTOMER DETAILS",
    `Name: ${data.customer.name}`,
    `Business: ${data.customer.business || "Not supplied"}`,
    `Email: ${data.customer.email}`,
    `WhatsApp: ${data.customer.whatsapp}`,
    ...(data.customer.clientBudget
      ? [`Client Expected Budget: ${data.customer.clientBudget}`]
      : []),
    ...(data.additionalAmount && data.additionalAmount > 0
      ? [
          `Service Estimate: ${formatPrice(data.serviceEstimateTotal ?? data.estimatedTotal - data.additionalAmount)} (${CURRENCY})`,
          `Customer Additional Amount: +${formatPrice(data.additionalAmount)} (${CURRENCY})`,
        ]
      : []),
    "",
    `${data.additionalAmount && data.additionalAmount > 0 ? "UPDATED ESTIMATED TOTAL" : "ESTIMATED STARTING TOTAL"}: ${formatPrice(data.estimatedTotal)} (${CURRENCY})`,
    "",
    "SELECTED SERVICES",
  ];

  for (const line of data.lines) {
    sections.push(
      `- ${line.title} | Est. ${formatPrice(line.subtotal)}${line.priceSuffix ? ` ${line.priceSuffix}` : ""}`
    );
    sections.push(`  Package: ${line.packageLabel}`);
    sections.push(`  Scope: ${line.quantityLabel}`);
    sections.push(`  Timeline: ${line.timeline}`);
    if (line.features.length > 0) {
      sections.push(`  Add-ons: ${line.features.map((f) => f.label).join(", ")}`);
    }
    if (line.description) {
      sections.push(`  Project Notes: ${line.description}`);
    }
    if (line.specialRequirements) {
      sections.push(`  Additional Requirements: ${line.specialRequirements}`);
    }
  }

  if (data.customer.additionalNotes) {
    sections.push("", `ADDITIONAL PROJECT NOTES: ${data.customer.additionalNotes}`);
  }

  return sections.join("\n");
}

export function buildAdminEmailHtml(
  data: QuotationPdfData,
  logoSrc = "cid:agendado-logo"
): string {
  const formattedDate = new Date(data.createdAtIso).toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  });

  const serviceRows = data.lines
    .map(
      (line) => `
      <tr>
        <td style="padding:10px 0;border-bottom:1px solid #e5e7eb;vertical-align:top;">
          <strong style="color:#1a1a1a;font-size:14px;">${escapeHtml(line.title)}</strong><br/>
          <span style="color:#52525b;font-size:12.5px;">
            ${escapeHtml(line.packageLabel)} &bull; ${escapeHtml(line.quantityLabel)} &bull; ${escapeHtml(line.timeline)}
          </span>
          ${
            line.features.length
              ? `<br/><span style="color:#52525b;font-size:12px;">Add-ons: ${escapeHtml(line.features.map((f) => f.label).join(", "))}</span>`
              : ""
          }
          ${
            line.description
              ? `<br/><span style="color:#3f3f46;font-size:12px;">Notes: ${escapeHtml(line.description)}</span>`
              : ""
          }
          ${
            line.specialRequirements
              ? `<br/><span style="color:#4a172c;font-size:12px;">Additional Requirements: ${escapeHtml(line.specialRequirements)}</span>`
              : ""
          }
        </td>
        <td style="padding:10px 0 10px 12px;border-bottom:1px solid #e5e7eb;text-align:right;vertical-align:top;font-weight:700;color:#1a1a1a;white-space:nowrap;">
          ${escapeHtml(formatPrice(line.subtotal))}${escapeHtml(line.priceSuffix)}
        </td>
      </tr>`
    )
    .join("");

  return `
  <!DOCTYPE html>
  <html lang="en">
  <head>
    <meta charset="utf-8"/>
    <meta name="viewport" content="width=device-width,initial-scale=1.0"/>
    <title>New AGENDADO Booking ${escapeHtml(data.bookingReference)}</title>
  </head>
  <body style="margin:0;padding:0;background-color:#f4f6ea;font-family:Arial,Helvetica,sans-serif;color:#1a1a1a;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="padding:20px 12px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:600px;background-color:#ffffff;border-radius:14px;overflow:hidden;border:1px solid #e5e7db;">
            <tr>
              <td style="background-color:#1a1a1a;padding:20px 24px;border-bottom:4px solid #dcfe50;">
                <table role="presentation" cellspacing="0" cellpadding="0">
                  <tr>
                    <td style="vertical-align:middle;padding-right:12px;">
                      <img src="${escapeHtml(logoSrc)}" alt="AGENDADO — Digital Growth &amp; Automation Studio" width="40" height="40" style="display:block;width:40px;height:40px;border-radius:8px;border:1px solid #3f3f46;color:#dcfe50;font-weight:800;font-size:11px;" />
                    </td>
                    <td style="vertical-align:middle;">
                      <div style="color:#dcfe50;font-size:11px;font-weight:700;letter-spacing:0.1em;">ADMIN BOOKING NOTIFICATION</div>
                      <div style="color:#fbfeeb;font-size:18px;font-weight:800;margin-top:2px;">${escapeHtml(data.bookingReference)} &bull; ${escapeHtml(formatPrice(data.estimatedTotal))}</div>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>
            <tr>
              <td style="padding:22px 24px;">
                <p style="margin:0 0 12px;font-size:13px;color:#52525b;">Submitted: ${escapeHtml(formattedDate)}</p>
                <div style="background-color:#f9faf5;border:1px solid #e5e7db;border-radius:10px;padding:14px 16px;margin-bottom:16px;font-size:14px;line-height:1.6;">
                  <strong>Customer:</strong> ${escapeHtml(data.customer.name)}<br/>
                  <strong>Business:</strong> ${escapeHtml(data.customer.business || "Not supplied")}<br/>
                  <strong>Email:</strong> <a href="mailto:${escapeHtml(data.customer.email)}" style="color:#1a1a1a;">${escapeHtml(data.customer.email)}</a><br/>
                  <strong>WhatsApp:</strong> ${escapeHtml(data.customer.whatsapp)}
                  ${
                    data.customer.clientBudget
                      ? `<br/><strong>Client Expected Budget:</strong> <span style="color:#4a172c;font-weight:700;">${escapeHtml(data.customer.clientBudget)}</span>`
                      : ""
                  }
                </div>
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border-collapse:collapse;">
                  ${serviceRows}
                  ${
                    data.additionalAmount && data.additionalAmount > 0
                      ? `<tr>
                    <td style="padding:10px 0 4px;font-size:13px;color:#52525b;">Service Estimate (${CURRENCY})</td>
                    <td style="padding:10px 0 4px;text-align:right;font-weight:700;font-size:14px;">${escapeHtml(formatPrice(data.serviceEstimateTotal ?? data.estimatedTotal - data.additionalAmount))}</td>
                  </tr>
                  <tr>
                    <td style="padding:4px 0;font-size:13px;color:#4a172c;">Customer Additional Amount</td>
                    <td style="padding:4px 0;text-align:right;font-weight:700;font-size:14px;color:#4a172c;">+${escapeHtml(formatPrice(data.additionalAmount))}</td>
                  </tr>`
                      : ""
                  }
                  <tr>
                    <td style="padding:14px 0 4px;font-weight:700;font-size:15px;">${data.additionalAmount && data.additionalAmount > 0 ? `Updated Estimated Total (${CURRENCY})` : `Estimated Starting Total (${CURRENCY})`}</td>
                    <td style="padding:14px 0 4px;text-align:right;font-weight:800;font-size:18px;">${escapeHtml(formatPrice(data.estimatedTotal))}</td>
                  </tr>
                </table>
                ${
                  data.customer.additionalNotes
                    ? `<div style="margin-top:14px;padding:12px 14px;background-color:#f4f6ea;border-radius:8px;font-size:13px;"><strong>Additional Notes:</strong><br/>${escapeHtml(data.customer.additionalNotes)}</div>`
                    : ""
                }
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
  </html>`;
}

export async function sendBookingEmails(
  data: QuotationPdfData,
  pdfBytes: Uint8Array | null,
  options: { sendAdmin?: boolean } = { sendAdmin: true }
): Promise<{
  emailStatus: EmailDeliveryStatus;
  emailError?: string;
}> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  const from = process.env.RESEND_FROM?.trim();
  const adminTo =
    process.env.LEAD_NOTIFICATION_EMAIL?.trim() || "madebyagendado@gmail.com";
  const contactReplyTo =
    process.env.NEXT_PUBLIC_CONTACT_EMAIL?.trim() ||
    "madebyagendado@gmail.com";

  if (!apiKey || !from) {
    console.warn(
      "Email delivery skipped: RESEND_API_KEY or RESEND_FROM is not configured."
    );
    return {
      emailStatus: "not_configured",
      emailError: "Email service is not configured.",
    };
  }

  const resend = new Resend(apiKey);
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim()?.replace(/\/$/, "");

  let logoBytes: Buffer | null = null;
  try {
    logoBytes = await fs.readFile(path.join(process.cwd(), "public", "logo.jpeg"));
  } catch {
    logoBytes = null;
  }

  const logoSrc = logoBytes
    ? "cid:agendado-logo"
    : siteUrl
      ? `${siteUrl}/logo.jpeg`
      : "cid:agendado-logo";

  const attachments: Array<{
    filename: string;
    content: Buffer;
    contentType?: string;
    contentId?: string;
  }> = [];

  if (pdfBytes) {
    attachments.push({
      filename: `AGENDADO-Quotation-${data.bookingReference}.pdf`,
      content: Buffer.from(pdfBytes),
      contentType: "application/pdf",
    });
  }

  if (logoBytes) {
    attachments.push({
      filename: "agendado-logo.jpg",
      content: logoBytes,
      contentType: "image/jpeg",
      contentId: "agendado-logo",
    });
  }

  let emailStatus: EmailDeliveryStatus = "failed";
  let emailError: string | undefined;

  // 1. Separate Customer Thank-You Email
  try {
    const customerSend = await resend.emails.send({
      from,
      to: data.customer.email,
      ...(contactReplyTo ? { replyTo: contactReplyTo } : {}),
      subject: "Thank You! We've Received Your Booking – AGENDADO",
      html: buildCustomerEmailHtml(data, logoSrc),
      text: buildCustomerEmailText(data),
      attachments,
    });

    if (customerSend.error) {
      emailStatus = "failed";
      emailError = customerSend.error.message;
      console.error(
        "Resend customer email failed:",
        customerSend.error.name,
        customerSend.error.message
      );
    } else {
      emailStatus = "accepted";
    }
  } catch (err) {
    emailStatus = "failed";
    emailError = err instanceof Error ? err.message : "Unknown email error";
    console.error("Resend customer email threw:", emailError);
  }

  // 2. Separate Admin Notification Email (runs independently even if customer email failed)
  if (options.sendAdmin && adminTo) {
    try {
      const adminSend = await resend.emails.send({
        from,
        to: adminTo,
        replyTo: data.customer.email,
        subject: `New AGENDADO Booking ${data.bookingReference} — ${formatPrice(data.estimatedTotal)}`,
        html: buildAdminEmailHtml(data, logoSrc),
        text: buildAdminEmailText(data),
        attachments,
      });

      if (adminSend.error) {
        console.error(
          "Resend admin notification failed:",
          adminSend.error.name,
          adminSend.error.message
        );
      }
    } catch (err) {
      const adminErrMsg =
        err instanceof Error ? err.message : "Unknown email error";
      console.error("Resend admin notification threw:", adminErrMsg);
    }
  }

  return { emailStatus, emailError };
}
