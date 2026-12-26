"use client";

import { useMemo, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  ArrowLeft,
  ArrowUpRight,
  Check,
  Download,
  FileText,
  Mail,
  Minus,
  Plus,
  Sparkles,
  Trash2,
} from "lucide-react";

import {
  ADDITIONAL_CHARGES_POLICY,
  calculateBookingEstimate,
  ESTIMATE_CONFIRMATION_NOTE,
  formatPrice,
  getDefaultServiceSelection,
  getServiceCatalogItem,
  QUOTATION_DISCLAIMER,
  SERVICE_CATALOG,
  THIRD_PARTY_CHARGES_POLICY,
  type CalculatedServiceLine,
  type SelectedServiceConfig,
  type ServiceId,
} from "@/lib/booking-catalog";
import { bookingCustomerSchema } from "@/lib/booking-schema";
import { site, whatsappUrl } from "@/lib/site";
import { ServiceArtwork } from "@/components/artwork";
import { SwipeSlider } from "@/components/swipe-slider";

type BookingStage = "select" | "details" | "review" | "success";

interface CustomerFormState {
  name: string;
  business: string;
  email: string;
  whatsapp: string;
  additionalNotes: string;
  website: string; // honeypot
}

interface BookingSuccessData {
  id?: string;
  bookingReference: string;
  createdAt: string;
  estimatedTotal: number;
  lines: CalculatedServiceLine[];
  emailStatus: "accepted" | "sent" | "failed" | "not_configured";
  emailError?: string;
  pdfToken: string;
  customerEmail: string;
  customerName: string;
}

const STAGE_STEPS: { id: BookingStage; num: string; label: string }[] = [
  { id: "select", num: "01", label: "Services" },
  { id: "details", num: "02", label: "Details" },
  { id: "review", num: "03", label: "Review" },
  { id: "success", num: "04", label: "Confirmed" },
];

export function BookingFlow({
  initialService,
  configured,
}: {
  initialService: string;
  configured: boolean;
}) {
  const reducedMotion = useReducedMotion();
  const topRef = useRef<HTMLDivElement>(null);

  const validInitial = SERVICE_CATALOG.find((s) => s.id === initialService)?.id;

  const [stage, setStage] = useState<BookingStage>("select");
  const [selections, setSelections] = useState<SelectedServiceConfig[]>(() =>
    validInitial ? [getDefaultServiceSelection(validInitial)] : []
  );
  const [activeEditId, setActiveEditId] = useState<ServiceId | null>(
    validInitial || null
  );

  const [customer, setCustomer] = useState<CustomerFormState>({
    name: "",
    business: "",
    email: "",
    whatsapp: "",
    additionalNotes: "",
    website: "",
  });
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [pdfError, setPdfError] = useState("");
  const [retryingEmail, setRetryingEmail] = useState(false);
  const [retryEmailMessage, setRetryEmailMessage] = useState("");
  const [successData, setSuccessData] = useState<BookingSuccessData | null>(
    null
  );

  const submittingRef = useRef(false);

  const estimate = useMemo(
    () => calculateBookingEstimate(selections),
    [selections]
  );

  function scrollToFlowTop() {
    topRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function toggleService(serviceId: ServiceId) {
    setSelections((prev) => {
      const exists = prev.some((item) => item.serviceId === serviceId);
      if (exists) {
        const next = prev.filter((item) => item.serviceId !== serviceId);
        if (activeEditId === serviceId) {
          setActiveEditId(next[0]?.serviceId || null);
        }
        return next;
      }
      const added = getDefaultServiceSelection(serviceId);
      setActiveEditId(serviceId);
      return [...prev, added];
    });
  }

  function updateService(
    serviceId: ServiceId,
    updater: (current: SelectedServiceConfig) => SelectedServiceConfig
  ) {
    setSelections((prev) =>
      prev.map((item) =>
        item.serviceId === serviceId ? updater(item) : item
      )
    );
  }

  function toggleFeature(serviceId: ServiceId, featureId: string) {
    updateService(serviceId, (curr) => {
      const has = curr.featureIds.includes(featureId);
      return {
        ...curr,
        featureIds: has
          ? curr.featureIds.filter((f) => f !== featureId)
          : [...curr.featureIds, featureId],
      };
    });
  }

  function handleSwipeToDetails() {
    if (selections.length === 0) return;
    setTimeout(() => {
      setStage("details");
      scrollToFlowTop();
    }, 240);
  }

  function handleValidateAndReview(e: React.FormEvent) {
    e.preventDefault();
    const parsed = bookingCustomerSchema.safeParse({
      name: customer.name,
      business: customer.business,
      email: customer.email,
      whatsapp: customer.whatsapp,
      additionalNotes: customer.additionalNotes,
    });

    if (!parsed.success) {
      const nextErrors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] || "form");
        if (!nextErrors[key]) nextErrors[key] = issue.message;
      }
      setFieldErrors(nextErrors);
      return;
    }

    setFieldErrors({});
    setSubmitError("");
    setStage("review");
    scrollToFlowTop();
  }

  async function handleConfirmBooking() {
    if (submittingRef.current || submitting || successData) return;

    submittingRef.current = true;
    setSubmitting(true);
    setSubmitError("");

    try {
      const response = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: selections,
          customer: {
            name: customer.name,
            business: customer.business,
            email: customer.email,
            whatsapp: customer.whatsapp,
            additionalNotes: customer.additionalNotes,
          },
          website: customer.website,
        }),
      });

      const payload = (await response.json().catch(() => null)) as {
        success?: boolean;
        id?: string;
        error?: string;
        bookingReference?: string;
        createdAt?: string;
        estimatedTotal?: number;
        lines?: CalculatedServiceLine[];
        emailStatus?: "accepted" | "sent" | "failed" | "not_configured";
        emailError?: string;
        pdfToken?: string;
      } | null;

      if (!response.ok || !payload?.success || !payload.bookingReference) {
        if (response.status === 429) {
          setSubmitError(
            "Too many bookings were submitted recently. Please try again in a few minutes."
          );
          return;
        }
        setSubmitError(
          payload?.error ||
            "Your booking could not be saved. Please review your details and try again."
        );
        return;
      }

      setSuccessData({
        id: payload.id,
        bookingReference: payload.bookingReference,
        createdAt: payload.createdAt || new Date().toISOString(),
        estimatedTotal: payload.estimatedTotal ?? estimate.estimatedTotal,
        lines: payload.lines ?? estimate.lines,
        emailStatus: payload.emailStatus ?? "not_configured",
        emailError: payload.emailError,
        pdfToken: payload.pdfToken || "",
        customerEmail: customer.email,
        customerName: customer.name,
      });
      setStage("success");
      scrollToFlowTop();
    } catch {
      setSubmitError(
        "Connection interrupted. Please check your internet and try again."
      );
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  }

  async function handleDownloadPdf() {
    if (!successData?.pdfToken || downloadingPdf) return;
    setDownloadingPdf(true);
    setPdfError("");

    try {
      const res = await fetch("/api/bookings/pdf", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token: successData.pdfToken }),
      });

      if (!res.ok) {
        setPdfError("Could not download PDF. Please try again.");
        return;
      }

      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `AGENDADO-Quotation-${successData.bookingReference}.pdf`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    } catch {
      setPdfError("Could not download PDF. Please try again.");
    } finally {
      setDownloadingPdf(false);
    }
  }

  async function handleRetryEmail() {
    if (!successData?.pdfToken || retryingEmail) return;
    setRetryingEmail(true);
    setRetryEmailMessage("");

    try {
      const res = await fetch("/api/bookings/retry-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          token: successData.pdfToken,
          leadId: successData.id,
        }),
      });
      const data = (await res.json().catch(() => null)) as {
        emailStatus?: "accepted" | "sent" | "failed" | "not_configured";
        error?: string;
      } | null;

      if (res.ok && (data?.emailStatus === "accepted" || data?.emailStatus === "sent")) {
        setSuccessData((prev) =>
          prev ? { ...prev, emailStatus: data.emailStatus!, emailError: undefined } : prev
        );
        setRetryEmailMessage("");
      } else {
        setRetryEmailMessage(
          data?.error || "Email delivery is still unavailable. Please download your PDF below."
        );
      }
    } catch {
      setRetryEmailMessage("Could not reach email service. Please download your PDF below.");
    } finally {
      setRetryingEmail(false);
    }
  }

  function handleResetBooking() {
    setSelections([]);
    setActiveEditId(null);
    setCustomer({
      name: "",
      business: "",
      email: "",
      whatsapp: "",
      additionalNotes: "",
      website: "",
    });
    setFieldErrors({});
    setSubmitError("");
    setSuccessData(null);
    setStage("select");
    scrollToFlowTop();
  }

  const currentStageIdx = STAGE_STEPS.findIndex((s) => s.id === stage);

  return (
    <div ref={topRef} className="booking-shell">
      {/* Progress Tracker */}
      <nav className="booking-stepper" aria-label="Booking progress">
        {STAGE_STEPS.map((step, idx) => {
          const isDone = idx < currentStageIdx;
          const isActive = idx === currentStageIdx;
          return (
            <div
              key={step.id}
              className={[
                "booking-step",
                isActive ? "is-active" : "",
                isDone ? "is-done" : "",
              ]
                .filter(Boolean)
                .join(" ")}
            >
              <span className="booking-step-dot">
                {isDone ? <Check size={14} strokeWidth={2.75} /> : step.num}
              </span>
              <span className="booking-step-label">{step.label}</span>
            </div>
          );
        })}
      </nav>

      <AnimatePresence mode="wait">
        {/* ── STAGE 1: SELECT & CUSTOMIZE SERVICES ── */}
        {stage === "select" && (
          <motion.div
            key="stage-select"
            initial={reducedMotion ? false : { opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reducedMotion ? undefined : { opacity: 0, y: -12 }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            className="booking-layout"
          >
            <div className="booking-main">
              <div className="booking-section-head">
                <div>
                  <span className="eyebrow">01 / BUILD YOUR SCOPE</span>
                  <h2>Select services.</h2>
                </div>
                <p>
                  Tap <strong>+</strong> on one or more services to customize
                  your package and see a live starting estimate.
                </p>
              </div>

              {/* Service Selection Cards */}
              <div className="booking-cards-grid">
                {SERVICE_CATALOG.map((service) => {
                  const isSelected = selections.some(
                    (s) => s.serviceId === service.id
                  );

                  return (
                    <motion.article
                      key={service.id}
                      layout={!reducedMotion}
                      className={[
                        "booking-service-card",
                        `booking-tone-${service.artIndex}`,
                        isSelected ? "is-selected" : "",
                      ]
                        .filter(Boolean)
                        .join(" ")}
                    >
                      <div className="booking-card-visual">
                        <ServiceArtwork index={service.artIndex} />
                      </div>

                      <div className="booking-card-body">
                        <div className="booking-card-meta">
                          <span className="booking-card-num">
                            {service.number} / {service.priceUnitLabel.toUpperCase()}
                          </span>
                          <span className="booking-card-price">
                            From {formatPrice(service.startingPrice)}
                            {service.priceSuffix ? `${service.priceSuffix}` : ""}
                          </span>
                        </div>

                        <h3>{service.title}</h3>
                        <p>{service.description}</p>

                        <ul className="booking-card-inclusions">
                          {service.includedFeatures.map((feat) => (
                            <li key={feat}>
                              <Check size={14} strokeWidth={2.5} />
                              <span>{feat}</span>
                            </li>
                          ))}
                        </ul>

                        {service.packageNote && (
                          <p className="booking-card-note">{service.packageNote}</p>
                        )}

                        <div className="booking-card-actions">
                          <button
                            type="button"
                            onClick={() => toggleService(service.id)}
                            className={
                              isSelected
                                ? "booking-add-btn is-selected"
                                : "booking-add-btn"
                            }
                            aria-pressed={isSelected}
                          >
                            {isSelected ? (
                              <>
                                <Check size={16} strokeWidth={2.75} />
                                Selected
                              </>
                            ) : (
                              <>
                                <Plus size={16} strokeWidth={2.5} />
                                Add service
                              </>
                            )}
                          </button>

                          {isSelected && (
                            <button
                              type="button"
                              className="booking-customize-link"
                              onClick={() =>
                                setActiveEditId((prev) =>
                                  prev === service.id ? null : service.id
                                )
                              }
                            >
                              {activeEditId === service.id
                                ? "Hide options"
                                : "Customize"}
                            </button>
                          )}
                        </div>
                      </div>
                    </motion.article>
                  );
                })}
              </div>

              {/* Individual Service Customizations */}
              <AnimatePresence>
                {selections.length > 0 && (
                  <motion.section
                    initial={reducedMotion ? false : { opacity: 0, y: 16 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={reducedMotion ? undefined : { opacity: 0, y: 10 }}
                    transition={{ duration: 0.3 }}
                    className="customization-stack"
                    aria-label="Service customization"
                  >
                    <div className="customization-header">
                      <span className="eyebrow">
                        <Sparkles size={14} /> CUSTOMIZE SELECTED SERVICES
                      </span>
                      <p>
                        Tailor each service below. Special additions, extra pages/posts,
                        or custom requirements may increase your final quotation. We will
                        always confirm additional costs before starting extra work.
                      </p>
                    </div>

                    {selections.map((selection) => {
                      const catalog = getServiceCatalogItem(selection.serviceId);
                      const line = estimate.lines.find(
                        (l) => l.serviceId === selection.serviceId
                      );
                      if (!catalog || !line) return null;

                      const isExpanded = activeEditId === selection.serviceId;
                      const unitWord =
                        selection.quantity === 1
                          ? catalog.quantityConfig.unitSingular
                          : catalog.quantityConfig.unitPlural;

                      return (
                        <motion.div
                          key={selection.serviceId}
                          layout={!reducedMotion}
                          className={[
                            "customizer-card",
                            isExpanded ? "is-expanded" : "",
                          ]
                            .filter(Boolean)
                            .join(" ")}
                        >
                          <div className="customizer-top">
                            <button
                              type="button"
                              className="customizer-toggle"
                              onClick={() =>
                                setActiveEditId((prev) =>
                                  prev === selection.serviceId
                                    ? null
                                    : selection.serviceId
                                )
                              }
                              aria-expanded={isExpanded}
                            >
                              <div>
                                <span className="customizer-num">
                                  {catalog.number}
                                </span>
                                <strong>{catalog.title}</strong>
                                <small>
                                  {line.packageLabel} &bull; {line.quantityLabel}
                                  {line.features.length > 0
                                    ? ` • ${line.features.length} add-on${line.features.length > 1 ? "s" : ""}`
                                    : ""}
                                </small>
                              </div>

                              <span className="customizer-subtotal">
                                {formatPrice(line.subtotal)}
                              </span>
                            </button>

                            <button
                              type="button"
                              className="customizer-remove"
                              onClick={() => toggleService(selection.serviceId)}
                              aria-label={`Remove ${catalog.title}`}
                              title={`Remove ${catalog.title}`}
                            >
                              <Trash2 size={16} />
                            </button>
                          </div>

                          <AnimatePresence initial={false}>
                            {isExpanded && (
                              <motion.div
                                initial={
                                  reducedMotion
                                    ? false
                                    : { height: 0, opacity: 0 }
                                }
                                animate={{ height: "auto", opacity: 1 }}
                                exit={
                                  reducedMotion
                                    ? undefined
                                    : { height: 0, opacity: 0 }
                                }
                                transition={{
                                  duration: 0.3,
                                  ease: [0.22, 1, 0.36, 1],
                                }}
                                style={{ overflow: "hidden" }}
                              >
                                <div className="customizer-body">
                                  {/* Package selector */}
                                  <div className="customizer-group">
                                    <label className="customizer-label">
                                      Package / Scope
                                    </label>
                                    <div className="option-grid">
                                      {catalog.packages.map((pkg) => {
                                        const active =
                                          selection.packageId === pkg.id;
                                        return (
                                          <button
                                            key={pkg.id}
                                            type="button"
                                            onClick={() =>
                                              updateService(
                                                selection.serviceId,
                                                (curr) => ({
                                                  ...curr,
                                                  packageId: pkg.id,
                                                })
                                              )
                                            }
                                            className={
                                              active
                                                ? "option-pill-card is-active"
                                                : "option-pill-card"
                                            }
                                          >
                                            <div className="option-pill-head">
                                              <strong>{pkg.label}</strong>
                                              <span>
                                                {pkg.priceDelta === 0
                                                  ? "Included"
                                                  : `+${formatPrice(pkg.priceDelta)}`}
                                              </span>
                                            </div>
                                            <small>{pkg.summary}</small>
                                          </button>
                                        );
                                      })}
                                    </div>
                                  </div>

                                  {/* Quantity + Timeline row */}
                                  <div className="customizer-split">
                                    <div className="customizer-group">
                                      <label className="customizer-label">
                                        {catalog.quantityConfig.label}
                                      </label>
                                      <div className="qty-stepper">
                                        <button
                                          type="button"
                                          onClick={() =>
                                            updateService(
                                              selection.serviceId,
                                              (curr) => ({
                                                ...curr,
                                                quantity: Math.max(
                                                  catalog.quantityConfig.min,
                                                  curr.quantity -
                                                    catalog.quantityConfig.step
                                                ),
                                              })
                                            )
                                          }
                                          disabled={
                                            selection.quantity <=
                                            catalog.quantityConfig.min
                                          }
                                          aria-label="Decrease quantity"
                                        >
                                          <Minus size={16} />
                                        </button>

                                        <span>
                                          <strong>{selection.quantity}</strong>{" "}
                                          {unitWord}
                                        </span>

                                        <button
                                          type="button"
                                          onClick={() =>
                                            updateService(
                                              selection.serviceId,
                                              (curr) => ({
                                                ...curr,
                                                quantity: Math.min(
                                                  catalog.quantityConfig.max,
                                                  curr.quantity +
                                                    catalog.quantityConfig.step
                                                ),
                                              })
                                            )
                                          }
                                          disabled={
                                            selection.quantity >=
                                            catalog.quantityConfig.max
                                          }
                                          aria-label="Increase quantity"
                                        >
                                          <Plus size={16} />
                                        </button>
                                      </div>
                                      <small className="qty-hint">
                                        {catalog.quantityConfig.includedUnits}{" "}
                                        included • +
                                        {formatPrice(
                                          catalog.quantityConfig
                                            .pricePerExtraUnit
                                        )}{" "}
                                        per extra{" "}
                                        {catalog.quantityConfig.unitSingular}
                                      </small>
                                    </div>

                                    <div className="customizer-group">
                                      <label className="customizer-label">
                                        Expected delivery timeline
                                      </label>
                                      <div className="chip-row">
                                        {catalog.timelines.map((tl) => {
                                          const active =
                                            selection.timeline === tl;
                                          return (
                                            <button
                                              key={tl}
                                              type="button"
                                              onClick={() =>
                                                updateService(
                                                  selection.serviceId,
                                                  (curr) => ({
                                                    ...curr,
                                                    timeline: tl,
                                                  })
                                                )
                                              }
                                              className={
                                                active
                                                  ? "choice-chip is-active"
                                                  : "choice-chip"
                                              }
                                            >
                                              {tl}
                                            </button>
                                          );
                                        })}
                                      </div>
                                    </div>
                                  </div>

                                  {/* Additional features */}
                                  <div className="customizer-group">
                                    <label className="customizer-label">
                                      Additional features
                                    </label>
                                    <div className="chip-row">
                                      {catalog.features.map((feat) => {
                                        const active =
                                          selection.featureIds.includes(
                                            feat.id
                                          );
                                        return (
                                          <button
                                            key={feat.id}
                                            type="button"
                                            onClick={() =>
                                              toggleFeature(
                                                selection.serviceId,
                                                feat.id
                                              )
                                            }
                                            className={
                                              active
                                                ? "choice-chip is-active"
                                                : "choice-chip"
                                            }
                                          >
                                            {active && <Check size={14} />}
                                            {feat.label}
                                            <em>
                                              {feat.priceDelta === 0
                                                ? "Included"
                                                : `+${formatPrice(feat.priceDelta)}`}
                                            </em>
                                          </button>
                                        );
                                      })}
                                    </div>
                                  </div>

                                  {/* Description & Special requirements */}
                                  <div className="customizer-split">
                                    <div className="form-field">
                                      <label
                                        htmlFor={`desc-${selection.serviceId}`}
                                      >
                                        Project description (optional)
                                      </label>
                                      <textarea
                                        id={`desc-${selection.serviceId}`}
                                        rows={3}
                                        maxLength={2000}
                                        placeholder={
                                          catalog.placeholders.description
                                        }
                                        value={selection.description}
                                        onChange={(e) =>
                                          updateService(
                                            selection.serviceId,
                                            (curr) => ({
                                              ...curr,
                                              description: e.target.value,
                                            })
                                          )
                                        }
                                      />
                                    </div>

                                    <div className="form-field">
                                      <label
                                        htmlFor={`req-${selection.serviceId}`}
                                      >
                                        Special requirements (optional)
                                      </label>
                                      <textarea
                                        id={`req-${selection.serviceId}`}
                                        rows={3}
                                        maxLength={1000}
                                        placeholder={
                                          catalog.placeholders
                                            .specialRequirements
                                        }
                                        value={selection.specialRequirements}
                                        onChange={(e) =>
                                          updateService(
                                            selection.serviceId,
                                            (curr) => ({
                                              ...curr,
                                              specialRequirements:
                                                e.target.value,
                                            })
                                          )
                                        }
                                      />
                                    </div>
                                  </div>
                                </div>
                              </motion.div>
                            )}
                          </AnimatePresence>
                        </motion.div>
                      );
                    })}
                  </motion.section>
                )}
              </AnimatePresence>
            </div>

            {/* Sticky Interactive Booking Summary */}
            <aside className="booking-summary-aside" aria-label="Booking summary">
              <div className="booking-summary-card">
                <div className="summary-head">
                  <span className="eyebrow">BOOKING SUMMARY</span>
                  <span className="summary-count">
                    {estimate.lines.length} selected
                  </span>
                </div>

                {estimate.lines.length === 0 ? (
                  <div className="summary-empty">
                    <p>
                      No services added yet. Click <strong>+ Add service</strong>{" "}
                      on any card to start building your estimate.
                    </p>
                  </div>
                ) : (
                  <ul className="summary-lines">
                    {estimate.lines.map((line) => (
                      <li key={line.serviceId} className="summary-line">
                        <div>
                          <strong>{line.title}</strong>
                          <small>
                            Base {formatPrice(line.startingPrice)} &bull;{" "}
                            {line.packageLabel} &bull; {line.quantityLabel}
                          </small>
                          {line.features.length > 0 && (
                            <small>
                              + {line.features.map((f) => f.label).join(", ")}
                            </small>
                          )}
                        </div>
                        <div className="summary-line-right">
                          <span>{formatPrice(line.subtotal)}</span>
                          <button
                            type="button"
                            onClick={() => toggleService(line.serviceId)}
                            aria-label={`Remove ${line.title}`}
                          >
                            Remove
                          </button>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}

                <div className="summary-total-row">
                  <div>
                    <span>Estimated Starting Total</span>
                    <small>INR (Initial Estimate)</small>
                  </div>
                  <strong>{formatPrice(estimate.estimatedTotal)}</strong>
                </div>

                <div className="summary-policy-box">
                  <p className="summary-disclaimer">{ESTIMATE_CONFIRMATION_NOTE}</p>
                  <p className="summary-disclaimer">{ADDITIONAL_CHARGES_POLICY}</p>
                  <p className="summary-disclaimer">{THIRD_PARTY_CHARGES_POLICY}</p>
                </div>

                <SwipeSlider
                  label={
                    estimate.lines.length === 0
                      ? "Select a service to continue"
                      : "Swipe to continue"
                  }
                  completedLabel="Proceeding…"
                  disabled={estimate.lines.length === 0}
                  onComplete={handleSwipeToDetails}
                  ariaLabel="Swipe to continue to customer details"
                />

                {estimate.lines.length > 0 && (
                  <button
                    type="button"
                    className="booking-fallback-btn"
                    onClick={() => {
                      setStage("details");
                      scrollToFlowTop();
                    }}
                  >
                    Continue to customer details
                    <ArrowUpRight size={16} />
                  </button>
                )}
              </div>
            </aside>
          </motion.div>
        )}

        {/* ── STAGE 2: CUSTOMER DETAILS ── */}
        {stage === "details" && (
          <motion.div
            key="stage-details"
            initial={reducedMotion ? false : { opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reducedMotion ? undefined : { opacity: 0, y: -12 }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            className="booking-stage-panel"
          >
            <div className="stage-topbar">
              <button
                type="button"
                className="stage-back-btn"
                onClick={() => {
                  setStage("select");
                  scrollToFlowTop();
                }}
              >
                <ArrowLeft size={16} /> Back to services
              </button>

              <div className="stage-mini-pill">
                <span>
                  {estimate.lines.length} service
                  {estimate.lines.length > 1 ? "s" : ""}
                </span>
                <strong>Est. {formatPrice(estimate.estimatedTotal)}</strong>
              </div>
            </div>

            <div className="booking-section-head">
              <div>
                <span className="eyebrow">02 / YOUR INFORMATION</span>
                <h2>Where should we send your quotation?</h2>
              </div>
              <p>
                We&apos;ll email your estimated quotation PDF and follow up on
                WhatsApp to confirm your final scope.
              </p>
            </div>

            <form
              className="enquiry-form booking-details-form"
              onSubmit={handleValidateAndReview}
              noValidate
            >
              <div className="form-field">
                <label htmlFor="booking-name">Full name *</label>
                <input
                  id="booking-name"
                  type="text"
                  autoComplete="name"
                  placeholder="Alex Mercer"
                  value={customer.name}
                  onChange={(e) =>
                    setCustomer((c) => ({ ...c, name: e.target.value }))
                  }
                  aria-invalid={Boolean(fieldErrors.name)}
                />
                {fieldErrors.name && (
                  <span className="form-error" role="alert">
                    {fieldErrors.name}
                  </span>
                )}
              </div>

              <div className="form-field">
                <label htmlFor="booking-business">
                  Business name (optional)
                </label>
                <input
                  id="booking-business"
                  type="text"
                  autoComplete="organization"
                  placeholder="Studio or company name"
                  value={customer.business}
                  onChange={(e) =>
                    setCustomer((c) => ({ ...c, business: e.target.value }))
                  }
                />
              </div>

              <div className="form-field">
                <label htmlFor="booking-email">Email address *</label>
                <input
                  id="booking-email"
                  type="email"
                  autoComplete="email"
                  placeholder="you@gmail.com"
                  value={customer.email}
                  onChange={(e) =>
                    setCustomer((c) => ({ ...c, email: e.target.value }))
                  }
                  aria-invalid={Boolean(fieldErrors.email)}
                />
                {fieldErrors.email && (
                  <span className="form-error" role="alert">
                    {fieldErrors.email}
                  </span>
                )}
              </div>

              <div className="form-field">
                <label htmlFor="booking-whatsapp">
                  WhatsApp / mobile number *
                </label>
                <input
                  id="booking-whatsapp"
                  type="tel"
                  autoComplete="tel"
                  placeholder="+91 98765 43210"
                  value={customer.whatsapp}
                  onChange={(e) =>
                    setCustomer((c) => ({ ...c, whatsapp: e.target.value }))
                  }
                  aria-invalid={Boolean(fieldErrors.whatsapp)}
                />
                {fieldErrors.whatsapp && (
                  <span className="form-error" role="alert">
                    {fieldErrors.whatsapp}
                  </span>
                )}
              </div>

              <div className="form-field form-full">
                <label htmlFor="booking-notes">
                  Additional project information (optional)
                </label>
                <textarea
                  id="booking-notes"
                  rows={4}
                  maxLength={2500}
                  placeholder="Any links, goals, or context you'd like us to review before we prepare your final quotation..."
                  value={customer.additionalNotes}
                  onChange={(e) =>
                    setCustomer((c) => ({
                      ...c,
                      additionalNotes: e.target.value,
                    }))
                  }
                />
              </div>

              {/* Honeypot */}
              <div
                aria-hidden="true"
                style={{ position: "absolute", left: "-10000px" }}
              >
                <label htmlFor="booking-website">Website</label>
                <input
                  id="booking-website"
                  tabIndex={-1}
                  autoComplete="off"
                  value={customer.website}
                  onChange={(e) =>
                    setCustomer((c) => ({ ...c, website: e.target.value }))
                  }
                />
              </div>

              <p className="form-hint form-full">
                Your details are used solely to prepare your quotation and
                respond to your booking. See our{" "}
                <Link href="/privacy-policy">
                  <u>Privacy Policy</u>
                </Link>
                .
              </p>

              <div className="form-full booking-details-footer">
                <button type="submit" className="button button-lime">
                  Review final booking
                  <span>
                    <ArrowUpRight size={20} />
                  </span>
                </button>
              </div>
            </form>
          </motion.div>
        )}

        {/* ── STAGE 3: FINAL REVIEW & SWIPE TO CONFIRM ── */}
        {stage === "review" && (
          <motion.div
            key="stage-review"
            initial={reducedMotion ? false : { opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reducedMotion ? undefined : { opacity: 0, y: -12 }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            className="booking-stage-panel"
          >
            <div className="stage-topbar">
              <div className="stage-topbar-actions">
                <button
                  type="button"
                  className="stage-back-btn"
                  onClick={() => {
                    setStage("select");
                    scrollToFlowTop();
                  }}
                  disabled={submitting}
                >
                  <ArrowLeft size={16} /> Edit services
                </button>
                <button
                  type="button"
                  className="stage-back-btn"
                  onClick={() => {
                    setStage("details");
                    scrollToFlowTop();
                  }}
                  disabled={submitting}
                >
                  <ArrowLeft size={16} /> Edit details
                </button>
              </div>
            </div>

            <div className="booking-section-head">
              <div>
                <span className="eyebrow">03 / FINAL REVIEW</span>
                <h2>Review &amp; confirm booking.</h2>
              </div>
              <p>
                Verify your selected services and contact details, then swipe to
                confirm your estimated quotation request.
              </p>
            </div>

            <div className="review-grid">
              <div className="review-card">
                <h3>Customer details</h3>
                <dl className="review-dl">
                  <div>
                    <dt>Full name</dt>
                    <dd>{customer.name}</dd>
                  </div>
                  {customer.business && (
                    <div>
                      <dt>Business</dt>
                      <dd>{customer.business}</dd>
                    </div>
                  )}
                  <div>
                    <dt>Email</dt>
                    <dd>{customer.email}</dd>
                  </div>
                  <div>
                    <dt>WhatsApp</dt>
                    <dd>{customer.whatsapp}</dd>
                  </div>
                  {customer.additionalNotes && (
                    <div>
                      <dt>Additional notes</dt>
                      <dd>{customer.additionalNotes}</dd>
                    </div>
                  )}
                </dl>
              </div>

              <div className="review-card">
                <h3>Selected services</h3>
                <ul className="review-services">
                  {estimate.lines.map((line) => (
                    <li key={line.serviceId}>
                      <div className="review-service-top">
                        <strong>{line.title}</strong>
                        <span>
                          {formatPrice(line.subtotal)}
                          {line.priceSuffix ? ` ${line.priceSuffix}` : ""}
                        </span>
                      </div>
                      <p>
                        {line.packageLabel} &bull; {line.quantityLabel} &bull;{" "}
                        {line.timeline}
                      </p>
                      <small className="review-inclusions">
                        Package includes: {line.includedFeatures.join(", ")}
                      </small>
                      {line.features.length > 0 && (
                        <small>
                          Selected add-ons:{" "}
                          {line.features.map((f) => f.label).join(", ")}
                        </small>
                      )}
                      {line.description && (
                        <small>Project notes: {line.description}</small>
                      )}
                      {line.specialRequirements && (
                        <small>
                          Special requirements: {line.specialRequirements}
                        </small>
                      )}
                    </li>
                  ))}
                </ul>

                <div className="review-total">
                  <div>
                    <span>Estimated Starting Total</span>
                    <small>{ESTIMATE_CONFIRMATION_NOTE}</small>
                  </div>
                  <strong>{formatPrice(estimate.estimatedTotal)}</strong>
                </div>

                <div className="summary-policy-box">
                  <p className="summary-disclaimer">{ADDITIONAL_CHARGES_POLICY}</p>
                  <p className="summary-disclaimer">{THIRD_PARTY_CHARGES_POLICY}</p>
                </div>

                {!configured && (
                  <p className="form-error" role="status">
                    Online bookings are not available in this environment yet.
                  </p>
                )}

                {submitError && (
                  <p className="form-error" role="alert">
                    {submitError}
                  </p>
                )}

                <SwipeSlider
                  label="Swipe to confirm booking"
                  loadingLabel="Confirming & generating quotation…"
                  completedLabel="Booking confirmed"
                  disabled={!configured}
                  loading={submitting}
                  completed={Boolean(successData)}
                  onComplete={handleConfirmBooking}
                  ariaLabel="Swipe to confirm final booking"
                />

                <button
                  type="button"
                  className="booking-fallback-btn"
                  disabled={!configured || submitting || Boolean(successData)}
                  onClick={handleConfirmBooking}
                >
                  {submitting ? "Confirming booking…" : "Confirm booking"}
                  <ArrowUpRight size={16} />
                </button>
              </div>
            </div>
          </motion.div>
        )}

        {/* ── STAGE 4: BOOKING SUCCESS & RECEIPT ── */}
        {stage === "success" && successData && (
          <motion.div
            key="stage-success"
            initial={reducedMotion ? false : { opacity: 0, y: 24, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
            className="receipt-wrapper"
            role="status"
          >
            <div className="receipt-card">
              <div className="receipt-top">
                <div className="receipt-badge">
                  <Image
                    src="/logo.jpeg"
                    alt="AGENDADO — Digital Growth & Automation Studio"
                    width={48}
                    height={48}
                    className="receipt-logo-img"
                  />
                  <div>
                    <span className="eyebrow">BOOKING CONFIRMED</span>
                    <h2>Thank you, {successData.customerName}.</h2>
                  </div>
                </div>

                <div className="receipt-ref-box">
                  <small>BOOKING REFERENCE</small>
                  <strong>{successData.bookingReference}</strong>
                </div>
              </div>

              <p className="receipt-intro">
                Your service selection has been saved. AGENDADO will review your
                requirements and contact you to confirm the final quotation.
              </p>

              {/* Email delivery status */}
              <div
                className={[
                  "receipt-email-status",
                  successData.emailStatus === "sent" ||
                  successData.emailStatus === "accepted"
                    ? "is-sent"
                    : "is-fallback",
                ].join(" ")}
              >
                <Mail size={18} />
                {successData.emailStatus === "sent" ||
                successData.emailStatus === "accepted" ? (
                  <span>
                    Your quotation email was accepted for delivery to{" "}
                    <strong>{successData.customerEmail}</strong>. Please check
                    your inbox (and spam folder).
                  </span>
                ) : (
                  <div className="receipt-email-fallback-body">
                    <span>
                      Your booking is saved! We could not send the confirmation
                      email to <strong>{successData.customerEmail}</strong> right
                      now. Please download your PDF quotation below.
                    </span>
                    {successData.emailStatus === "failed" && (
                      <button
                        type="button"
                        className="receipt-retry-btn"
                        onClick={handleRetryEmail}
                        disabled={retryingEmail}
                      >
                        {retryingEmail ? "Retrying email…" : "Retry sending email"}
                      </button>
                    )}
                    {retryEmailMessage && (
                      <small className="receipt-retry-msg">{retryEmailMessage}</small>
                    )}
                  </div>
                )}
              </div>

              {/* Itemized receipt summary */}
              <div className="receipt-items">
                {successData.lines.map((line) => (
                  <div key={line.serviceId} className="receipt-item">
                    <div>
                      <strong>{line.title}</strong>
                      <small>
                        {line.packageLabel} &bull; {line.quantityLabel} &bull;{" "}
                        {line.timeline}
                      </small>
                    </div>
                    <span>{formatPrice(line.subtotal)}</span>
                  </div>
                ))}

                <div className="receipt-total">
                  <span>Estimated Starting Total</span>
                  <strong>{formatPrice(successData.estimatedTotal)}</strong>
                </div>
              </div>

              <p className="summary-disclaimer">{QUOTATION_DISCLAIMER}</p>

              {pdfError && (
                <p className="form-error" role="alert">
                  {pdfError}
                </p>
              )}

              <div className="receipt-actions">
                <button
                  type="button"
                  className="button button-lime"
                  onClick={handleDownloadPdf}
                  disabled={downloadingPdf || !successData.pdfToken}
                >
                  <FileText size={18} />
                  {downloadingPdf
                    ? "Preparing PDF…"
                    : "Download Quotation PDF"}
                  <span>
                    <Download size={18} />
                  </span>
                </button>

                {whatsappUrl(successData.lines[0]?.serviceId) && (
                  <a
                    href={whatsappUrl(successData.lines[0]?.serviceId)!}
                    className="button button-dark"
                    target="_blank"
                    rel="noreferrer"
                  >
                    Follow up on WhatsApp
                    <span>
                      <ArrowUpRight size={18} />
                    </span>
                  </a>
                )}

                <a
                  href={`mailto:${site.email}?subject=${encodeURIComponent(`Booking ${successData.bookingReference} - AGENDADO`)}`}
                  className="stage-back-btn"
                >
                  <Mail size={16} />
                  {site.email}
                </a>

                <button
                  type="button"
                  className="stage-back-btn"
                  onClick={handleResetBooking}
                >
                  Start another booking
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
