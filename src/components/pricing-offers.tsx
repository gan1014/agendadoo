"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  ArrowUpRight,
  Check,
  Copy,
  Eye,
  Mail,
  MessageCircle,
  Sparkles,
  X,
} from "lucide-react";

import {
  buildPackageWhatsappUrl,
  EXCLUSIVE_OFFERS,
  offerToBookable,
  packageToBookable,
  PRICING_PACKAGES,
  type BookableItemSummary,
} from "@/lib/pricing-offers";
import { packageBookingSchema } from "@/lib/package-booking-schema";
import { site } from "@/lib/site";
import { Reveal } from "@/components/interactive";
import { ScrollText } from "@/components/scroll-text";

interface BookingFormState {
  name: string;
  business: string;
  whatsapp: string;
  email: string;
  businessCategory: string;
  additionalRequirements: string;
  website: string; // honeypot
}

interface BookingConfirmation {
  bookingReference: string;
  itemName: string;
  priceLabel: string;
  customerName: string;
  businessName: string;
  whatsapp: string;
  email: string;
  businessCategory: string;
  additionalRequirements: string;
}

const EMPTY_FORM: BookingFormState = {
  name: "",
  business: "",
  whatsapp: "",
  email: "",
  businessCategory: "",
  additionalRequirements: "",
  website: "",
};

const BUSINESS_CATEGORIES = [
  "Retail / E-commerce",
  "Restaurant / Cafe / Food",
  "Real Estate / Construction",
  "Healthcare / Clinic / Wellness",
  "Beauty / Salon / Fashion",
  "Education / Coaching",
  "Tech / SaaS / Startup",
  "Professional Services / Agency",
  "Other",
] as const;

export function PackageModals({
  detailItem,
  bookingItem,
  onClose,
  onBookFromDetails,
}: {
  detailItem: BookableItemSummary | null;
  bookingItem: BookableItemSummary | null;
  onClose: () => void;
  onBookFromDetails: (item: BookableItemSummary) => void;
}) {
  const reducedMotion = useReducedMotion();
  const [form, setForm] = useState<BookingFormState>(EMPTY_FORM);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [confirmation, setConfirmation] = useState<BookingConfirmation | null>(
    null
  );
  const [copiedDetails, setCopiedDetails] = useState(false);

  const submittingRef = useRef(false);
  const isModalOpen = Boolean(detailItem || bookingItem);

  useEffect(() => {
    setConfirmation(null);
    setSubmitError("");
    setFieldErrors({});
    setCopiedDetails(false);
  }, [bookingItem?.id, bookingItem?.kind]);

  useEffect(() => {
    if (!isModalOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };

    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [isModalOpen, onClose]);

  async function handleSubmitBooking(event: React.FormEvent) {
    event.preventDefault();
    if (!bookingItem || submittingRef.current || submitting || confirmation) {
      return;
    }

    const parsed = packageBookingSchema.safeParse({
      itemKind: bookingItem.kind,
      itemId: bookingItem.id,
      name: form.name,
      business: form.business,
      whatsapp: form.whatsapp,
      email: form.email,
      businessCategory: form.businessCategory,
      additionalRequirements: form.additionalRequirements,
      website: form.website,
    });

    if (!parsed.success) {
      const nextErrors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] || "form");
        if (!nextErrors[key]) nextErrors[key] = issue.message;
      }
      setFieldErrors(nextErrors);
      setSubmitError("Please check the highlighted fields below.");
      return;
    }

    setFieldErrors({});
    setSubmitError("");
    submittingRef.current = true;
    setSubmitting(true);

    try {
      const response = await fetch("/api/package-bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });

      const payload = (await response.json().catch(() => null)) as {
        success?: boolean;
        bookingReference?: string;
        itemName?: string;
        priceLabel?: string;
        error?: string;
      } | null;

      if (!response.ok || !payload?.success || !payload.bookingReference) {
        if (response.status === 429) {
          setSubmitError(
            "Too many booking requests were sent recently. Please try again in a few minutes."
          );
          return;
        }
        setSubmitError(
          payload?.error ||
            "Your booking request could not be submitted. Please try again."
        );
        return;
      }

      setConfirmation({
        bookingReference: payload.bookingReference,
        itemName: payload.itemName || bookingItem.name,
        priceLabel: payload.priceLabel || bookingItem.priceLabel,
        customerName: parsed.data.name,
        businessName: parsed.data.business,
        whatsapp: parsed.data.whatsapp,
        email: parsed.data.email,
        businessCategory: parsed.data.businessCategory,
        additionalRequirements: parsed.data.additionalRequirements,
      });
    } catch {
      setSubmitError(
        "Connection interrupted. Please check your internet and try again."
      );
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  }

  function handleCopyDetails() {
    if (!confirmation) return;
    const summary = [
      `AGENDADO Booking Reference: ${confirmation.bookingReference}`,
      `Package: ${confirmation.itemName} (${confirmation.priceLabel})`,
      `Name: ${confirmation.customerName}`,
      `Business: ${confirmation.businessName} (${confirmation.businessCategory})`,
      `WhatsApp: ${confirmation.whatsapp}`,
      `Email: ${confirmation.email}`,
      ...(confirmation.additionalRequirements
        ? [`Requirements: ${confirmation.additionalRequirements}`]
        : []),
    ].join("\n");

    navigator.clipboard?.writeText(summary).then(
      () => {
        setCopiedDetails(true);
        setTimeout(() => setCopiedDetails(false), 2500);
      },
      () => null
    );
  }

  const confirmationWhatsappHref = confirmation
    ? buildPackageWhatsappUrl({
        phone: site.whatsapp,
        itemName: confirmation.itemName,
        priceLabel: confirmation.priceLabel,
        customerName: confirmation.customerName,
        businessName: confirmation.businessName,
        businessCategory: confirmation.businessCategory,
        whatsapp: confirmation.whatsapp,
        email: confirmation.email,
        additionalRequirements: confirmation.additionalRequirements,
        bookingReference: confirmation.bookingReference,
      })
    : null;

  const fallbackWhatsappHref = bookingItem
    ? buildPackageWhatsappUrl({
        phone: site.whatsapp,
        itemName: bookingItem.name,
        priceLabel: bookingItem.priceLabel,
        customerName: form.name,
        businessName: form.business,
        businessCategory: form.businessCategory,
        whatsapp: form.whatsapp,
        email: form.email,
        additionalRequirements: form.additionalRequirements,
      })
    : null;

  return (
    <>
      <AnimatePresence>
        {detailItem && (
          <motion.div
            key="pkg-details-backdrop"
            className="ag-modal-backdrop"
            initial={reducedMotion ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={reducedMotion ? undefined : { opacity: 0 }}
            transition={{ duration: 0.22 }}
            onClick={onClose}
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-labelledby="pkg-details-title"
              className="ag-modal-panel ag-details-modal"
              initial={
                reducedMotion ? false : { opacity: 0, y: 20, scale: 0.98 }
              }
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={
                reducedMotion ? undefined : { opacity: 0, y: 12, scale: 0.98 }
              }
              transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                className="ag-modal-close"
                aria-label="Close package details"
                onClick={onClose}
              >
                <X size={20} />
              </button>

              <div className="ag-details-media">
                <Image
                  src={detailItem.image}
                  alt={detailItem.imageAlt}
                  fill
                  sizes="(max-width: 768px) 100vw, 720px"
                  className="ag-details-img"
                  style={{
                    objectPosition: detailItem.imagePosition || "center",
                  }}
                  unoptimized={detailItem.image.endsWith(".svg")}
                />
                {detailItem.badge && (
                  <span className="pkg-badge ag-modal-badge">
                    {detailItem.badge}
                  </span>
                )}
              </div>

              <div className="ag-details-body">
                <div className="ag-details-head">
                  <div>
                    <span className="eyebrow">
                      {detailItem.kind === "offer"
                        ? "EXCLUSIVE OFFER"
                        : "MONTHLY PACKAGE"}
                    </span>
                    <h3 id="pkg-details-title">{detailItem.name}</h3>
                  </div>

                  <div className="ag-details-price">
                    <strong>{detailItem.priceLabel}</strong>
                    {detailItem.originalPrice && (
                      <span className="offer-original-price">
                        {detailItem.originalPrice}
                      </span>
                    )}
                  </div>
                </div>

                {detailItem.validity && (
                  <p className="ag-details-validity">{detailItem.validity}</p>
                )}

                <p className="ag-details-desc">{detailItem.shortDescription}</p>

                <div className="ag-details-list-wrap">
                  <span className="eyebrow">INCLUDED DELIVERABLES</span>
                  <ul className="ag-details-list">
                    {detailItem.deliverables.map((item) => (
                      <li key={item}>
                        <Check size={17} strokeWidth={2.5} />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="ag-details-footer">
                  <button
                    type="button"
                    className="button button-lime"
                    onClick={() => onBookFromDetails(detailItem)}
                  >
                    {detailItem.kind === "offer"
                      ? "Claim This Offer"
                      : "Book This Package"}
                    <span>
                      <ArrowUpRight size={20} />
                    </span>
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {bookingItem && (
          <motion.div
            key="pkg-booking-backdrop"
            className="ag-modal-backdrop"
            initial={reducedMotion ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={reducedMotion ? undefined : { opacity: 0 }}
            transition={{ duration: 0.22 }}
            onClick={onClose}
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-labelledby="pkg-booking-title"
              className="ag-modal-panel ag-booking-modal"
              initial={
                reducedMotion ? false : { opacity: 0, y: 20, scale: 0.98 }
              }
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={
                reducedMotion ? undefined : { opacity: 0, y: 12, scale: 0.98 }
              }
              transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                className="ag-modal-close"
                aria-label="Close booking form"
                onClick={onClose}
              >
                <X size={20} />
              </button>

              {!confirmation ? (
                <form
                  className="ag-booking-form"
                  onSubmit={handleSubmitBooking}
                  noValidate
                >
                  <div className="ag-booking-head">
                    <span className="eyebrow">
                      {bookingItem.kind === "offer"
                        ? "CLAIM EXCLUSIVE OFFER"
                        : "BOOK PACKAGE"}
                    </span>
                    <h3 id="pkg-booking-title">
                      Request {bookingItem.name}
                    </h3>
                    <p>
                      Complete your details below. We&apos;ll confirm your
                      onboarding and next steps shortly.
                    </p>
                  </div>

                  <div className="ag-selected-banner">
                    <div>
                      <small>Selected {bookingItem.kind}</small>
                      <strong>{bookingItem.name}</strong>
                    </div>
                    <span className="ag-selected-price">
                      {bookingItem.priceLabel}
                    </span>
                  </div>

                  <div className="ag-honeypot" aria-hidden="true">
                    <label htmlFor="pkg-website">Website</label>
                    <input
                      id="pkg-website"
                      type="text"
                      tabIndex={-1}
                      autoComplete="off"
                      value={form.website}
                      onChange={(e) =>
                        setForm((p) => ({ ...p, website: e.target.value }))
                      }
                    />
                  </div>

                  <div className="ag-form-grid">
                    <div className="form-field">
                      <label htmlFor="pkg-name">Customer name *</label>
                      <input
                        id="pkg-name"
                        type="text"
                        required
                        placeholder="Your full name"
                        value={form.name}
                        onChange={(e) =>
                          setForm((p) => ({ ...p, name: e.target.value }))
                        }
                      />
                      {fieldErrors.name && (
                        <span className="form-error">{fieldErrors.name}</span>
                      )}
                    </div>

                    <div className="form-field">
                      <label htmlFor="pkg-business">Business name *</label>
                      <input
                        id="pkg-business"
                        type="text"
                        required
                        placeholder="Your brand or company"
                        value={form.business}
                        onChange={(e) =>
                          setForm((p) => ({ ...p, business: e.target.value }))
                        }
                      />
                      {fieldErrors.business && (
                        <span className="form-error">
                          {fieldErrors.business}
                        </span>
                      )}
                    </div>

                    <div className="form-field">
                      <label htmlFor="pkg-whatsapp">WhatsApp number *</label>
                      <input
                        id="pkg-whatsapp"
                        type="tel"
                        required
                        placeholder="+91 98765 43210"
                        value={form.whatsapp}
                        onChange={(e) =>
                          setForm((p) => ({ ...p, whatsapp: e.target.value }))
                        }
                      />
                      {fieldErrors.whatsapp && (
                        <span className="form-error">
                          {fieldErrors.whatsapp}
                        </span>
                      )}
                    </div>

                    <div className="form-field">
                      <label htmlFor="pkg-email">Email address *</label>
                      <input
                        id="pkg-email"
                        type="email"
                        required
                        placeholder="you@company.com"
                        value={form.email}
                        onChange={(e) =>
                          setForm((p) => ({ ...p, email: e.target.value }))
                        }
                      />
                      {fieldErrors.email && (
                        <span className="form-error">{fieldErrors.email}</span>
                      )}
                    </div>

                    <div className="form-field">
                      <label htmlFor="pkg-selected-input">
                        Selected package
                      </label>
                      <input
                        id="pkg-selected-input"
                        type="text"
                        readOnly
                        value={`${bookingItem.name} — ${bookingItem.priceLabel}`}
                        className="ag-readonly-input"
                      />
                    </div>

                    <div className="form-field">
                      <label htmlFor="pkg-category">Business category *</label>
                      <input
                        id="pkg-category"
                        type="text"
                        list="ag-business-categories"
                        required
                        placeholder="e.g. Retail, Clinic, Restaurant"
                        value={form.businessCategory}
                        onChange={(e) =>
                          setForm((p) => ({
                            ...p,
                            businessCategory: e.target.value,
                          }))
                        }
                      />
                      <datalist id="ag-business-categories">
                        {BUSINESS_CATEGORIES.map((cat) => (
                          <option key={cat} value={cat} />
                        ))}
                      </datalist>
                      {fieldErrors.businessCategory && (
                        <span className="form-error">
                          {fieldErrors.businessCategory}
                        </span>
                      )}
                    </div>

                    <div className="form-field form-full">
                      <label htmlFor="pkg-requirements">
                        Additional requirements (optional)
                      </label>
                      <textarea
                        id="pkg-requirements"
                        placeholder="Share your goals, Instagram handle, target audience, or any specific preferences..."
                        value={form.additionalRequirements}
                        onChange={(e) =>
                          setForm((p) => ({
                            ...p,
                            additionalRequirements: e.target.value,
                          }))
                        }
                      />
                    </div>
                  </div>

                  {submitError && (
                    <div className="ag-submit-error" role="alert">
                      <p>{submitError}</p>
                      {fallbackWhatsappHref && (
                        <a
                          href={fallbackWhatsappHref}
                          target="_blank"
                          rel="noreferrer"
                          className="text-link"
                        >
                          <MessageCircle size={17} /> Send via WhatsApp instead
                        </a>
                      )}
                    </div>
                  )}

                  <div className="ag-booking-actions">
                    <button
                      type="submit"
                      disabled={submitting}
                      className="button button-lime"
                    >
                      {submitting
                        ? "Submitting Request..."
                        : "Submit Booking Request"}
                      <span>
                        <ArrowUpRight size={20} />
                      </span>
                    </button>
                  </div>
                </form>
              ) : (
                <div className="ag-confirmation">
                  <div className="ag-confirmation-icon">
                    <Check size={28} strokeWidth={2.75} />
                  </div>

                  <span className="eyebrow">BOOKING REQUEST CONFIRMED</span>
                  <h3 id="pkg-booking-title">
                    Thank you, {confirmation.customerName}.
                  </h3>
                  <p>
                    Your booking request has been recorded. Our team will reach
                    out on WhatsApp and email to kick off your onboarding.
                  </p>

                  <div className="ag-confirmation-card">
                    <div>
                      <small>Reference</small>
                      <strong>{confirmation.bookingReference}</strong>
                    </div>
                    <div>
                      <small>Selected Package</small>
                      <strong>{confirmation.itemName}</strong>
                    </div>
                    <div>
                      <small>Price</small>
                      <strong>{confirmation.priceLabel}</strong>
                    </div>
                    <div>
                      <small>Business</small>
                      <strong>
                        {confirmation.businessName} (
                        {confirmation.businessCategory})
                      </strong>
                    </div>
                  </div>

                  <div className="ag-confirmation-actions">
                    {confirmationWhatsappHref ? (
                      <a
                        href={confirmationWhatsappHref}
                        target="_blank"
                        rel="noreferrer"
                        className="button button-lime"
                      >
                        Continue on WhatsApp
                        <span>
                          <MessageCircle size={18} />
                        </span>
                      </a>
                    ) : (
                      <button
                        type="button"
                        className="button button-lime"
                        onClick={handleCopyDetails}
                      >
                        {copiedDetails
                          ? "Details Copied"
                          : "Copy Summary for WhatsApp"}
                        <span>
                          <Copy size={18} />
                        </span>
                      </button>
                    )}

                    {site.email && (
                      <a
                        href={`mailto:${site.email}?subject=${encodeURIComponent(
                          `Booking ${confirmation.bookingReference} — ${confirmation.itemName}`
                        )}`}
                        className="text-link"
                      >
                        <Mail size={17} /> {site.email}
                      </a>
                    )}

                    <button
                      type="button"
                      className="pkg-btn-details"
                      onClick={() => {
                        setForm(EMPTY_FORM);
                        onClose();
                      }}
                    >
                      Done
                    </button>
                  </div>
                </div>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

export function PricingAndOffersShowcase({
  showPricing = true,
  showPricingHeader = true,
}: {
  showPricing?: boolean;
  showPricingHeader?: boolean;
}) {
  const [detailItem, setDetailItem] = useState<BookableItemSummary | null>(null);
  const [bookingItem, setBookingItem] = useState<BookableItemSummary | null>(
    null
  );

  function openDetails(item: BookableItemSummary) {
    setBookingItem(null);
    setDetailItem(item);
  }

  function openBooking(item: BookableItemSummary) {
    setDetailItem(null);
    setBookingItem(item);
  }

  function closeAllModals() {
    setDetailItem(null);
    setBookingItem(null);
  }

  return (
    <>
      {showPricing && (
        <section className="section pkg-section" id="pricing">
          {showPricingHeader && (
            <div className="section-heading">
              <Reveal>
                <span className="eyebrow">PRICING &amp; PACKAGES / 01 — 06</span>
                <ScrollText lines={["Monthly growth", "packages."]} />
              </Reveal>

              <ScrollText
                as="p"
                className="pkg-heading-sub"
                lines={[
                  "Pick a monthly content & management plan built to match your business pace. Click any package to inspect full deliverables or book immediately.",
                ]}
              />
            </div>
          )}

          <div className="pkg-grid">
            {PRICING_PACKAGES.map((pkg) => {
              const bookable = packageToBookable(pkg);
              const isFeatured = Boolean(pkg.badge);

              return (
                <Reveal key={pkg.id} className="pkg-reveal">
                  <article
                    className={`pkg-card ${isFeatured ? "is-featured" : ""}`}
                    onClick={() => openDetails(bookable)}
                  >
                    <div className="pkg-media">
                      <Image
                        src={pkg.image}
                        alt={pkg.imageAlt}
                        fill
                        sizes="(max-width: 640px) 100vw, (max-width: 1100px) 50vw, 33vw"
                        className="pkg-media-img"
                        style={{
                          objectPosition: pkg.imagePosition || "center",
                        }}
                        unoptimized={pkg.image.endsWith(".svg")}
                      />
                      <div className="pkg-media-overlay">
                        <span className="pkg-num">{pkg.number}</span>
                        {pkg.badge && (
                          <span className="pkg-badge">{pkg.badge}</span>
                        )}
                      </div>
                    </div>

                    <div className="pkg-body">
                      <div className="pkg-title-row">
                        <h3>{pkg.name}</h3>
                        <div className="pkg-price">
                          <strong>{pkg.priceDisplay}</strong>
                          <span>{pkg.billingLabel}</span>
                        </div>
                      </div>

                      <ul className="pkg-deliverables">
                        {pkg.deliverables.map((item) => (
                          <li key={item}>
                            <Check size={16} strokeWidth={2.5} />
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>

                      <div
                        className="pkg-actions"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          type="button"
                          className="pkg-btn-details"
                          onClick={() => openDetails(bookable)}
                        >
                          <Eye size={16} />
                          View Details
                        </button>

                        <button
                          type="button"
                          className="pkg-btn-book"
                          onClick={() => openBooking(bookable)}
                        >
                          Book Now
                          <span>
                            <ArrowUpRight size={16} />
                          </span>
                        </button>
                      </div>
                    </div>
                  </article>
                </Reveal>
              );
            })}
          </div>
        </section>
      )}

      {/* ── EXCLUSIVE OFFERS SECTION ── */}
      <section className="section offers-section" id="offers">
        <div className="section-heading">
          <Reveal>
            <span className="eyebrow">
              <Sparkles size={14} /> LIMITED-RUN BUNDLES
            </span>
            <ScrollText tone="light" lines={["Exclusive Offers"]} />
          </Reveal>

          <ScrollText
            as="p"
            tone="light"
            className="offers-subtitle"
            lines={[
              "More value for your business. Special opportunities to grow digitally.",
            ]}
          />
        </div>

        <div
          className={`offers-grid ${
            EXCLUSIVE_OFFERS.length === 1 ? "is-single" : ""
          }`}
        >
          {EXCLUSIVE_OFFERS.map((offer) => {
            const bookable = offerToBookable(offer);

            return (
              <Reveal key={offer.id} className="offer-reveal">
                <article
                  className="offer-card"
                  onClick={() => openDetails(bookable)}
                >
                  <div className="offer-media">
                    <Image
                      src={offer.image}
                      alt={offer.imageAlt}
                      fill
                      sizes="(max-width: 900px) 100vw, 48vw"
                      className="offer-media-img"
                      style={{
                        objectPosition: offer.imagePosition || "center 32%",
                      }}
                      unoptimized={offer.image.endsWith(".svg")}
                    />
                  </div>

                  <div className="offer-content">
                    <div className="offer-meta-top">
                      <span className="offer-tag">FEATURED OFFER</span>
                      {offer.validity && (
                        <span className="offer-validity">{offer.validity}</span>
                      )}
                    </div>

                    <h3>{offer.title}</h3>

                    <div className="offer-price-row">
                      <strong className="offer-price">
                        {offer.priceDisplay}
                      </strong>
                      {offer.originalPrice && (
                        <span className="offer-original-price">
                          {offer.originalPrice}
                        </span>
                      )}
                    </div>

                    <p className="offer-desc">{offer.shortDescription}</p>

                    <ul className="offer-deliverables">
                      {offer.deliverables.map((item) => (
                        <li key={item}>
                          <Check size={16} strokeWidth={2.5} />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>

                    <div
                      className="offer-actions"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        type="button"
                        className="offer-btn-view"
                        onClick={() => openDetails(bookable)}
                      >
                        View Offer
                      </button>

                      <button
                        type="button"
                        className="button button-lime offer-btn-claim"
                        onClick={() => openBooking(bookable)}
                      >
                        Claim Offer / Book Now
                        <span>
                          <ArrowUpRight size={19} />
                        </span>
                      </button>
                    </div>
                  </div>
                </article>
              </Reveal>
            );
          })}
        </div>
      </section>

      <PackageModals
        detailItem={detailItem}
        bookingItem={bookingItem}
        onClose={closeAllModals}
        onBookFromDetails={openBooking}
      />
    </>
  );
}
