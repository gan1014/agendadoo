"use client";

import { useMemo, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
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

type BookingStage = "select" | "customize" | "enquiry" | "success";

interface CustomerFormState {
  name: string;
  business: string;
  email: string;
  whatsapp: string;
  additionalNotes: string;
  website: string; // honeypot
}

const BUDGET_PRESETS = [
  "Not sure yet",
  "Under ₹2,000",
  "₹2,000 – ₹5,000",
  "₹5,000 – ₹10,000",
  "₹10,000+",
] as const;

interface BookingSuccessData {
  id?: string;
  bookingReference: string;
  createdAt: string;
  estimatedTotal: number;
  serviceEstimateTotal: number;
  additionalAmount: number;
  lines: CalculatedServiceLine[];
  emailStatus: "accepted" | "sent" | "failed" | "not_configured";
  emailError?: string;
  pdfToken: string;
  customerEmail: string;
  customerName: string;
  clientBudget?: string;
}

const STAGE_STEPS: { id: BookingStage; num: string; label: string }[] = [
  { id: "select", num: "01", label: "Services" },
  { id: "customize", num: "02", label: "Customize" },
  { id: "enquiry", num: "03", label: "Enquiry" },
  { id: "success", num: "04", label: "Confirmed" },
];

function buildMergedSpecialRequirements(
  typedNotes: string,
  customLabels: string[]
): string {
  const cleanNotes = typedNotes.trim();
  if (customLabels.length === 0) return cleanNotes;
  const tagLine = `To be quoted: ${customLabels.join(", ")}`;
  return cleanNotes ? `${tagLine}. ${cleanNotes}` : tagLine;
}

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

  const [stage, setStage] = useState<BookingStage>(
    validInitial ? "customize" : "select"
  );
  const [selections, setSelections] = useState<SelectedServiceConfig[]>(() =>
    validInitial ? [getDefaultServiceSelection(validInitial)] : []
  );
  const [activeServiceId, setActiveServiceId] = useState<ServiceId | null>(
    validInitial || null
  );
  const [customQuoteByService, setCustomQuoteByService] = useState<
    Partial<Record<ServiceId, string[]>>
  >({});

  const [customer, setCustomer] = useState<CustomerFormState>({
    name: "",
    business: "",
    email: "",
    whatsapp: "",
    additionalNotes: "",
    website: "",
  });
  const [budgetChoice, setBudgetChoice] = useState<string>("");
  const [customBudgetAmount, setCustomBudgetAmount] = useState<string>("");
  const [additionalAmountInput, setAdditionalAmountInput] = useState<string>("0");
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

  const activeSelection = useMemo(
    () =>
      selections.find((s) => s.serviceId === activeServiceId) ||
      selections[0] ||
      null,
    [selections, activeServiceId]
  );

  const activeCatalog = activeSelection
    ? getServiceCatalogItem(activeSelection.serviceId)
    : undefined;

  const activeLine = activeSelection
    ? estimate.lines.find((l) => l.serviceId === activeSelection.serviceId)
    : undefined;

  function getCustomQuoteLabels(serviceId: ServiceId): string[] {
    const ids = customQuoteByService[serviceId] || [];
    const catalog = getServiceCatalogItem(serviceId);
    if (!catalog || ids.length === 0) return [];
    return catalog.customQuoteOptions
      .filter((o) => ids.includes(o.id))
      .map((o) => o.label);
  }

  const totalCustomQuoteCount = useMemo(
    () =>
      selections.reduce(
        (sum, sel) => sum + (customQuoteByService[sel.serviceId]?.length || 0),
        0
      ),
    [selections, customQuoteByService]
  );

  const resolvedClientBudget = useMemo(() => {
    if (budgetChoice === "Custom amount") {
      const trimmed = customBudgetAmount.trim();
      if (!trimmed) return "";
      return trimmed.startsWith("₹") || /^inr/i.test(trimmed)
        ? trimmed
        : `₹${trimmed}`;
    }
    return budgetChoice;
  }, [budgetChoice, customBudgetAmount]);

  const additionalAmountCheck = useMemo(() => {
    const trimmed = additionalAmountInput.trim();
    if (trimmed === "") {
      return { value: 0, error: "" };
    }
    if (!/^\d+$/.test(trimmed)) {
      return {
        value: 0,
        error: "Enter a valid non-negative whole number in INR (no decimals or minus).",
      };
    }
    const parsed = Number(trimmed);
    if (!Number.isSafeInteger(parsed) || parsed > 10_000_000) {
      return {
        value: 0,
        error: "Additional amount cannot exceed ₹1,00,00,000.",
      };
    }
    return { value: parsed, error: "" };
  }, [additionalAmountInput]);

  const updatedEstimatedTotal =
    estimate.estimatedTotal + additionalAmountCheck.value;

  function scrollToFlowTop() {
    topRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function openServiceCustomizer(serviceId: ServiceId) {
    setSelections((prev) => {
      if (prev.some((item) => item.serviceId === serviceId)) return prev;
      return [...prev, getDefaultServiceSelection(serviceId)];
    });
    setActiveServiceId(serviceId);
    setStage("customize");
    scrollToFlowTop();
  }

  function removeService(serviceId: ServiceId) {
    setSelections((prev) => {
      const next = prev.filter((item) => item.serviceId !== serviceId);
      if (activeServiceId === serviceId) {
        setActiveServiceId(next[0]?.serviceId || null);
      }
      if (next.length === 0 && stage !== "select") {
        setStage("select");
      }
      return next;
    });
  }

  function updateService(
    serviceId: ServiceId,
    updater: (current: SelectedServiceConfig) => SelectedServiceConfig
  ) {
    setSelections((prev) =>
      prev.map((item) => (item.serviceId === serviceId ? updater(item) : item))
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

  function toggleCustomQuoteOption(serviceId: ServiceId, optionId: string) {
    setCustomQuoteByService((prev) => {
      const current = prev[serviceId] || [];
      const next = current.includes(optionId)
        ? current.filter((id) => id !== optionId)
        : [...current, optionId];
      return { ...prev, [serviceId]: next };
    });
  }

  function validateCustomerFields(): boolean {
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
      return false;
    }

    setFieldErrors({});
    return true;
  }

  async function handleConfirmBooking() {
    if (submittingRef.current || submitting || successData) return;
    if (selections.length === 0) return;
    if (additionalAmountCheck.error) {
      setSubmitError(additionalAmountCheck.error);
      return;
    }
    if (!validateCustomerFields()) {
      setSubmitError("Please complete the required contact fields above.");
      return;
    }

    submittingRef.current = true;
    setSubmitting(true);
    setSubmitError("");

    const payloadItems: SelectedServiceConfig[] = selections.map((sel) => ({
      ...sel,
      specialRequirements: buildMergedSpecialRequirements(
        sel.specialRequirements,
        getCustomQuoteLabels(sel.serviceId)
      ),
    }));

    try {
      const response = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: payloadItems,
          customer: {
            name: customer.name,
            business: customer.business,
            email: customer.email,
            whatsapp: customer.whatsapp,
            additionalNotes: customer.additionalNotes,
            clientBudget: resolvedClientBudget,
          },
          additionalAmount: additionalAmountCheck.value,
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
        serviceEstimateTotal?: number;
        additionalAmount?: number;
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
        estimatedTotal: payload.estimatedTotal ?? updatedEstimatedTotal,
        serviceEstimateTotal:
          payload.serviceEstimateTotal ?? estimate.estimatedTotal,
        additionalAmount:
          payload.additionalAmount ?? additionalAmountCheck.value,
        lines: payload.lines ?? estimate.lines,
        emailStatus: payload.emailStatus ?? "not_configured",
        emailError: payload.emailError,
        pdfToken: payload.pdfToken || "",
        customerEmail: customer.email,
        customerName: customer.name,
        clientBudget: resolvedClientBudget || undefined,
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

      if (
        res.ok &&
        (data?.emailStatus === "accepted" || data?.emailStatus === "sent")
      ) {
        setSuccessData((prev) =>
          prev
            ? { ...prev, emailStatus: data.emailStatus!, emailError: undefined }
            : prev
        );
        setRetryEmailMessage("");
      } else {
        setRetryEmailMessage(
          data?.error ||
            "Email delivery is still unavailable. Please download your PDF below."
        );
      }
    } catch {
      setRetryEmailMessage(
        "Could not reach email service. Please download your PDF below."
      );
    } finally {
      setRetryingEmail(false);
    }
  }

  function handleResetBooking() {
    setSelections([]);
    setActiveServiceId(null);
    setCustomQuoteByService({});
    setCustomer({
      name: "",
      business: "",
      email: "",
      whatsapp: "",
      additionalNotes: "",
      website: "",
    });
    setBudgetChoice("");
    setCustomBudgetAmount("");
    setAdditionalAmountInput("0");
    setFieldErrors({});
    setSubmitError("");
    setSuccessData(null);
    setStage("select");
    scrollToFlowTop();
  }

  const currentStageIdx = STAGE_STEPS.findIndex((s) => s.id === stage);
  const primarySelection = selections[0] || null;
  const primaryCatalog = primarySelection
    ? getServiceCatalogItem(primarySelection.serviceId)
    : undefined;

  return (
    <div ref={topRef} className="booking-shell">
      {/* Compact Progress Stepper */}
      <nav className="booking-stepper" aria-label="Booking progress">
        {STAGE_STEPS.map((step, idx) => {
          const isDone = idx < currentStageIdx;
          const isActive = idx === currentStageIdx;
          const canJump =
            stage !== "success" &&
            ((step.id === "select") ||
              (step.id === "customize" && selections.length > 0) ||
              (step.id === "enquiry" && selections.length > 0));

          return (
            <button
              key={step.id}
              type="button"
              disabled={!canJump}
              onClick={() => {
                if (!canJump) return;
                if (step.id === "customize" && !activeServiceId && selections[0]) {
                  setActiveServiceId(selections[0].serviceId);
                }
                setStage(step.id);
                scrollToFlowTop();
              }}
              className={[
                "booking-step",
                isActive ? "is-active" : "",
                isDone ? "is-done" : "",
              ]
                .filter(Boolean)
                .join(" ")}
            >
              <span className="booking-step-dot">
                {isDone ? <Check size={13} strokeWidth={2.75} /> : step.num}
              </span>
              <span className="booking-step-label">{step.label}</span>
            </button>
          );
        })}
      </nav>

      <AnimatePresence mode="wait">
        {/* ── STAGE 1: COMPACT SERVICE SELECTION GRID ── */}
        {stage === "select" && (
          <motion.div
            key="stage-select"
            initial={reducedMotion ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reducedMotion ? undefined : { opacity: 0, y: -8 }}
            transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
            className="booking-select-screen"
          >
            <div className="booking-compact-head">
              <div>
                <span className="eyebrow">01 / CHOOSE A SERVICE</span>
                <h2>What are we building?</h2>
              </div>

              {selections.length > 0 && (
                <div className="booking-scope-pill">
                  <span>
                    {selections.length} selected &bull;{" "}
                    <strong>{formatPrice(updatedEstimatedTotal)}</strong>
                    {totalCustomQuoteCount > 0 ? " + Custom quote" : ""}
                  </span>
                  <button
                    type="button"
                    className="booking-scope-cta"
                    onClick={() => {
                      setStage("enquiry");
                      scrollToFlowTop();
                    }}
                  >
                    Continue <ArrowRight size={15} />
                  </button>
                </div>
              )}
            </div>

            <div className="booking-cards-compact-grid">
              {SERVICE_CATALOG.map((service) => {
                const isSelected = selections.some(
                  (s) => s.serviceId === service.id
                );
                const selectedLine = estimate.lines.find(
                  (l) => l.serviceId === service.id
                );
                const priceText =
                  service.priceSuffix === "/month"
                    ? `${formatPrice(service.startingPrice)}/month`
                    : `Starting at ${formatPrice(service.startingPrice)}`;

                return (
                  <article
                    key={service.id}
                    className={[
                      "booking-compact-card",
                      `booking-tone-${service.artIndex}`,
                      isSelected ? "is-selected" : "",
                    ]
                      .filter(Boolean)
                      .join(" ")}
                  >
                    <div className="booking-compact-card-top">
                      <div className="booking-compact-art">
                        <ServiceArtwork index={service.artIndex} />
                      </div>
                      <div className="booking-compact-badges">
                        <span className="booking-card-num">
                          {service.number}
                        </span>
                        {isSelected && (
                          <span className="booking-selected-badge">
                            <Check size={12} strokeWidth={3} /> Added
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="booking-compact-card-body">
                      <h3>{service.title}</h3>
                      <p className="booking-compact-tagline">
                        {service.tagline}
                      </p>
                    </div>

                    <div className="booking-compact-card-foot">
                      <div className="booking-compact-price">
                        <small>
                          {isSelected ? "Current est." : "Starting price"}
                        </small>
                        <strong>
                          {isSelected && selectedLine
                            ? `${formatPrice(selectedLine.subtotal)}${selectedLine.priceSuffix}`
                            : priceText}
                        </strong>
                      </div>

                      <div className="booking-compact-btns">
                        {isSelected && (
                          <button
                            type="button"
                            className="booking-remove-icon-btn"
                            onClick={() => removeService(service.id)}
                            aria-label={`Remove ${service.title}`}
                            title={`Remove ${service.title}`}
                          >
                            <Trash2 size={15} />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => openServiceCustomizer(service.id)}
                          className={
                            isSelected
                              ? "booking-select-btn is-selected"
                              : "booking-select-btn"
                          }
                        >
                          {isSelected ? "Customize" : "Select / Customize"}
                          <ArrowRight size={15} />
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>

            {selections.length > 0 && (
              <div className="booking-mobile-sticky-bar">
                <div>
                  <small>
                    {selections.length} service
                    {selections.length > 1 ? "s" : ""}
                    {totalCustomQuoteCount > 0 ? " • +To be quoted" : ""}
                  </small>
                  <strong>Est. {formatPrice(updatedEstimatedTotal)}</strong>
                </div>
                <button
                  type="button"
                  className="booking-sticky-cta"
                  onClick={() => {
                    setStage("enquiry");
                    scrollToFlowTop();
                  }}
                >
                  Continue <ArrowRight size={16} />
                </button>
              </div>
            )}
          </motion.div>
        )}

        {/* ── STAGE 2: FOCUSED SERVICE DETAIL & CUSTOMIZATION ── */}
        {stage === "customize" && activeSelection && activeCatalog && activeLine && (
          <motion.div
            key={`stage-customize-${activeCatalog.id}`}
            initial={reducedMotion ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reducedMotion ? undefined : { opacity: 0, y: -8 }}
            transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
            className="booking-layout"
          >
            <div className="booking-main">
              {/* Top navigation bar */}
              <div className="stage-topbar">
                <button
                  type="button"
                  className="stage-back-btn"
                  onClick={() => {
                    setStage("select");
                    scrollToFlowTop();
                  }}
                >
                  <ArrowLeft size={16} /> All services
                </button>

                <div className="stage-switcher-pills">
                  {selections.map((sel) => {
                    const item = getServiceCatalogItem(sel.serviceId);
                    if (!item) return null;
                    const active = sel.serviceId === activeCatalog.id;
                    return (
                      <button
                        key={sel.serviceId}
                        type="button"
                        onClick={() => setActiveServiceId(sel.serviceId)}
                        className={
                          active
                            ? "stage-mini-switch is-active"
                            : "stage-mini-switch"
                        }
                      >
                        {item.short}
                      </button>
                    );
                  })}
                  {selections.length < SERVICE_CATALOG.length && (
                    <button
                      type="button"
                      className="stage-mini-switch is-add"
                      onClick={() => {
                        setStage("select");
                        scrollToFlowTop();
                      }}
                    >
                      <Plus size={13} /> Add service
                    </button>
                  )}
                </div>
              </div>

              {/* Service Header + Included Features Pills */}
              <section className="customizer-detail-hero">
                <div className="customizer-detail-top">
                  <div>
                    <span className="eyebrow">
                      {activeCatalog.number} /{" "}
                      {activeCatalog.priceUnitLabel.toUpperCase()}
                    </span>
                    <h2>{activeCatalog.title}</h2>
                  </div>
                  <div className="customizer-price-tag">
                    <small>Base price</small>
                    <strong>
                      {formatPrice(activeCatalog.startingPrice)}
                      {activeCatalog.priceSuffix || ""}
                    </strong>
                  </div>
                </div>

                <p className="customizer-detail-desc">
                  {activeCatalog.description}
                </p>

                <div className="included-pills-wrap">
                  <span className="customizer-label">
                    Included in base package
                  </span>
                  <div className="included-pills">
                    {activeCatalog.includedFeatures.map((feat) => (
                      <span key={feat} className="included-pill">
                        <Check size={13} strokeWidth={2.75} />
                        {feat}
                      </span>
                    ))}
                  </div>
                </div>

                {activeCatalog.packageNote && (
                  <p className="booking-card-note">
                    {activeCatalog.packageNote}
                  </p>
                )}
              </section>

              {/* Package / Scope */}
              <section className="customizer-panel">
                <div className="customizer-group">
                  <label className="customizer-label">Package / Scope</label>
                  <div className="option-grid">
                    {activeCatalog.packages.map((pkg) => {
                      const active = activeSelection.packageId === pkg.id;
                      return (
                        <button
                          key={pkg.id}
                          type="button"
                          onClick={() =>
                            updateService(activeCatalog.id, (curr) => ({
                              ...curr,
                              packageId: pkg.id,
                            }))
                          }
                          className={
                            active
                              ? "option-pill-card is-active"
                              : "option-pill-card"
                          }
                          aria-pressed={active}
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

                {/* Quantity + Timeline */}
                <div className="customizer-split">
                  <div className="customizer-group">
                    <label className="customizer-label">
                      {activeCatalog.quantityConfig.label}
                    </label>
                    <div className="qty-stepper">
                      <button
                        type="button"
                        onClick={() =>
                          updateService(activeCatalog.id, (curr) => ({
                            ...curr,
                            quantity: Math.max(
                              activeCatalog.quantityConfig.min,
                              curr.quantity - activeCatalog.quantityConfig.step
                            ),
                          }))
                        }
                        disabled={
                          activeSelection.quantity <=
                          activeCatalog.quantityConfig.min
                        }
                        aria-label="Decrease quantity"
                      >
                        <Minus size={16} />
                      </button>

                      <span>
                        <strong>{activeSelection.quantity}</strong>{" "}
                        {activeSelection.quantity === 1
                          ? activeCatalog.quantityConfig.unitSingular
                          : activeCatalog.quantityConfig.unitPlural}
                      </span>

                      <button
                        type="button"
                        onClick={() =>
                          updateService(activeCatalog.id, (curr) => ({
                            ...curr,
                            quantity: Math.min(
                              activeCatalog.quantityConfig.max,
                              curr.quantity + activeCatalog.quantityConfig.step
                            ),
                          }))
                        }
                        disabled={
                          activeSelection.quantity >=
                          activeCatalog.quantityConfig.max
                        }
                        aria-label="Increase quantity"
                      >
                        <Plus size={16} />
                      </button>
                    </div>
                    <small className="qty-hint">
                      {activeCatalog.quantityConfig.includedUnits} included
                      &bull; +
                      {formatPrice(
                        activeCatalog.quantityConfig.pricePerExtraUnit
                      )}{" "}
                      per extra {activeCatalog.quantityConfig.unitSingular}
                    </small>
                  </div>

                  <div className="customizer-group">
                    <label className="customizer-label">
                      Preferred timeline
                    </label>
                    <div className="chip-row">
                      {activeCatalog.timelines.map((tl) => {
                        const active = activeSelection.timeline === tl;
                        return (
                          <button
                            key={tl}
                            type="button"
                            onClick={() =>
                              updateService(activeCatalog.id, (curr) => ({
                                ...curr,
                                timeline: tl,
                              }))
                            }
                            className={
                              active ? "choice-chip is-active" : "choice-chip"
                            }
                            aria-pressed={active}
                          >
                            {tl}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Confirmed Add-ons */}
                <div className="customizer-group">
                  <label className="customizer-label">
                    Optional add-ons (confirmed pricing)
                  </label>
                  <div className="chip-row">
                    {activeCatalog.features.map((feat) => {
                      const active = activeSelection.featureIds.includes(
                        feat.id
                      );
                      return (
                        <button
                          key={feat.id}
                          type="button"
                          onClick={() =>
                            toggleFeature(activeCatalog.id, feat.id)
                          }
                          className={
                            active ? "choice-chip is-active" : "choice-chip"
                          }
                          aria-pressed={active}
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

                {/* Custom Quote Required Options */}
                <div className="customizer-group">
                  <label className="customizer-label">
                    <Sparkles size={13} /> Custom requirements (Custom quote
                    required)
                  </label>
                  <div className="chip-row">
                    {activeCatalog.customQuoteOptions.map((opt) => {
                      const active = (
                        customQuoteByService[activeCatalog.id] || []
                      ).includes(opt.id);
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() =>
                            toggleCustomQuoteOption(activeCatalog.id, opt.id)
                          }
                          className={
                            active
                              ? "choice-chip is-custom-quote is-active"
                              : "choice-chip is-custom-quote"
                          }
                          aria-pressed={active}
                        >
                          {active && <Check size={14} />}
                          {opt.label}
                          <em>To be quoted</em>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Additional requirements text input */}
                <div className="form-field">
                  <label htmlFor={`req-${activeCatalog.id}`}>
                    Additional requirements (optional)
                  </label>
                  <input
                    id={`req-${activeCatalog.id}`}
                    type="text"
                    maxLength={1000}
                    placeholder={activeCatalog.placeholders.specialRequirements}
                    value={activeSelection.specialRequirements}
                    onChange={(e) =>
                      updateService(activeCatalog.id, (curr) => ({
                        ...curr,
                        specialRequirements: e.target.value,
                      }))
                    }
                  />
                </div>

                {/* Customer-Entered Additional Amount */}
                <div className="additional-amount-box">
                  <div className="form-field">
                    <label htmlFor="booking-additional-amount">
                      Additional Amount (Optional)
                    </label>
                    <p className="additional-amount-help">
                      Enter any additional amount you would like included in
                      your estimated project budget.
                    </p>
                    <div className="additional-amount-input-wrap">
                      <span aria-hidden="true">₹</span>
                      <input
                        id="booking-additional-amount"
                        type="text"
                        inputMode="numeric"
                        maxLength={10}
                        placeholder="0"
                        value={additionalAmountInput}
                        onChange={(e) =>
                          setAdditionalAmountInput(e.target.value)
                        }
                        aria-invalid={Boolean(additionalAmountCheck.error)}
                      />
                      {additionalAmountInput !== "0" &&
                        additionalAmountInput !== "" && (
                          <button
                            type="button"
                            className="additional-amount-clear"
                            onClick={() => setAdditionalAmountInput("0")}
                          >
                            Reset
                          </button>
                        )}
                    </div>
                    {additionalAmountCheck.error && (
                      <span className="form-error" role="alert">
                        {additionalAmountCheck.error}
                      </span>
                    )}
                    <small className="qty-hint">
                      Your additional amount is included in your estimated
                      budget. Final project pricing will be discussed and
                      confirmed with you before work begins.
                    </small>
                  </div>
                </div>
              </section>
            </div>

            {/* Right Column: Live Estimated Price Summary */}
            <aside
              className="booking-summary-aside"
              aria-label="Estimated price summary"
            >
              <div className="booking-summary-card">
                <div className="summary-head">
                  <span className="eyebrow">ESTIMATE SUMMARY</span>
                  <span className="summary-count">
                    {estimate.lines.length} selected
                  </span>
                </div>

                <ul className="summary-lines">
                  {estimate.lines.map((line) => {
                    const customLabels = getCustomQuoteLabels(line.serviceId);
                    return (
                      <li key={line.serviceId} className="summary-line">
                        <div>
                          <strong>{line.title}</strong>
                          <small>
                            Base {formatPrice(line.startingPrice)} &bull;{" "}
                            {line.packageLabel} &bull; {line.quantityLabel}
                          </small>
                          {line.features.length > 0 && (
                            <small>
                              Add-ons:{" "}
                              {line.features.map((f) => f.label).join(", ")}
                            </small>
                          )}
                          {customLabels.length > 0 && (
                            <small className="summary-to-quote">
                              Custom: {customLabels.join(", ")} (To be quoted)
                            </small>
                          )}
                        </div>
                        <div className="summary-line-right">
                          <span>
                            {formatPrice(line.subtotal)}
                            {line.priceSuffix}
                          </span>
                          <button
                            type="button"
                            onClick={() => removeService(line.serviceId)}
                            aria-label={`Remove ${line.title}`}
                          >
                            Remove
                          </button>
                        </div>
                      </li>
                    );
                  })}
                </ul>

                {additionalAmountCheck.value > 0 && (
                  <div className="summary-budget-compare">
                    <div className="summary-compare-row">
                      <span>Service Estimate</span>
                      <span>{formatPrice(estimate.estimatedTotal)}</span>
                    </div>
                    <div className="summary-compare-row">
                      <span>Additional Amount (Customer)</span>
                      <strong>
                        +{formatPrice(additionalAmountCheck.value)}
                      </strong>
                    </div>
                  </div>
                )}

                <div className="summary-total-row">
                  <div>
                    <span>
                      {additionalAmountCheck.value > 0
                        ? "Updated Estimated Total"
                        : "Estimated Total"}
                    </span>
                    <small>
                      {totalCustomQuoteCount > 0
                        ? "INR + Custom items to be quoted"
                        : "INR (Initial Estimate)"}
                    </small>
                  </div>
                  <strong>{formatPrice(updatedEstimatedTotal)}</strong>
                </div>

                <div className="summary-policy-box">
                  <p className="summary-disclaimer">
                    {ADDITIONAL_CHARGES_POLICY}
                  </p>
                  <p className="summary-disclaimer">
                    {THIRD_PARTY_CHARGES_POLICY}
                  </p>
                </div>

                <button
                  type="button"
                  className="button button-lime booking-primary-full"
                  disabled={Boolean(additionalAmountCheck.error)}
                  onClick={() => {
                    setStage("enquiry");
                    scrollToFlowTop();
                  }}
                >
                  Continue to Project Details
                  <span>
                    <ArrowRight size={18} />
                  </span>
                </button>

                <button
                  type="button"
                  className="booking-fallback-btn"
                  onClick={() => {
                    setStage("select");
                    scrollToFlowTop();
                  }}
                >
                  <Plus size={15} /> Add or switch services
                </button>
              </div>
            </aside>

            {/* Mobile Sticky Bottom Action Bar */}
            <div className="booking-mobile-sticky-bar">
              <div>
                <small>
                  {activeCatalog.short}
                  {totalCustomQuoteCount > 0 ? " • +To be quoted" : ""}
                </small>
                <strong>Est. {formatPrice(updatedEstimatedTotal)}</strong>
              </div>
              <button
                type="button"
                className="booking-sticky-cta"
                disabled={Boolean(additionalAmountCheck.error)}
                onClick={() => {
                  setStage("enquiry");
                  scrollToFlowTop();
                }}
              >
                Next: Details <ArrowRight size={16} />
              </button>
            </div>
          </motion.div>
        )}

        {/* ── STAGE 3: FAST PROJECT ENQUIRY & CONFIRM ── */}
        {stage === "enquiry" && (
          <motion.div
            key="stage-enquiry"
            initial={reducedMotion ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reducedMotion ? undefined : { opacity: 0, y: -8 }}
            transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
            className="booking-layout"
          >
            <div className="booking-main">
              <div className="stage-topbar">
                <div className="stage-topbar-actions">
                  <button
                    type="button"
                    className="stage-back-btn"
                    onClick={() => {
                      setStage("customize");
                      scrollToFlowTop();
                    }}
                    disabled={submitting}
                  >
                    <ArrowLeft size={16} /> Edit customization
                  </button>
                  <button
                    type="button"
                    className="stage-back-btn"
                    onClick={() => {
                      setStage("select");
                      scrollToFlowTop();
                    }}
                    disabled={submitting}
                  >
                    All services
                  </button>
                </div>
              </div>

              <div className="booking-compact-head">
                <div>
                  <span className="eyebrow">03 / PROJECT ENQUIRY</span>
                  <h2>Where should we send your quotation?</h2>
                </div>
              </div>

              <form
                id="booking-enquiry-form"
                className="enquiry-form booking-fast-form"
                onSubmit={(e) => {
                  e.preventDefault();
                  handleConfirmBooking();
                }}
                noValidate
              >
                <div className="form-field">
                  <label htmlFor="booking-name">Customer name *</label>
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
                    Phone / WhatsApp *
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

                <div className="form-field">
                  <label htmlFor="booking-business">
                    Project title or business name
                  </label>
                  <input
                    id="booking-business"
                    type="text"
                    autoComplete="organization"
                    placeholder="Studio or project title"
                    value={customer.business}
                    onChange={(e) =>
                      setCustomer((c) => ({ ...c, business: e.target.value }))
                    }
                  />
                </div>

                {primarySelection && primaryCatalog && (
                  <div className="form-field form-full">
                    <label>
                      Preferred timeline ({primaryCatalog.short})
                    </label>
                    <div className="chip-row">
                      {primaryCatalog.timelines.map((tl) => {
                        const active = primarySelection.timeline === tl;
                        return (
                          <button
                            key={tl}
                            type="button"
                            onClick={() =>
                              updateService(primaryCatalog.id, (curr) => ({
                                ...curr,
                                timeline: tl,
                              }))
                            }
                            className={
                              active ? "choice-chip is-active" : "choice-chip"
                            }
                            aria-pressed={active}
                          >
                            {tl}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                <div className="form-field form-full">
                  <label>Your Project Budget (optional)</label>
                  <div className="chip-row">
                    {[...BUDGET_PRESETS, "Custom amount"].map((opt) => {
                      const active = budgetChoice === opt;
                      return (
                        <button
                          key={opt}
                          type="button"
                          onClick={() =>
                            setBudgetChoice((prev) => (prev === opt ? "" : opt))
                          }
                          className={
                            active ? "choice-chip is-active" : "choice-chip"
                          }
                          aria-pressed={active}
                        >
                          {opt}
                        </button>
                      );
                    })}
                  </div>
                  {budgetChoice === "Custom amount" && (
                    <input
                      id="booking-custom-budget"
                      type="text"
                      inputMode="numeric"
                      maxLength={40}
                      placeholder="Enter your expected budget in INR (e.g. 4,500)"
                      value={customBudgetAmount}
                      onChange={(e) => setCustomBudgetAmount(e.target.value)}
                      aria-label="Custom budget amount in INR"
                      style={{ marginTop: "8px" }}
                    />
                  )}
                  <small className="qty-hint">
                    Used as your target budget. If requirements exceed your
                    budget, we can propose an alternative or confirm extra
                    charges.
                  </small>
                </div>

                {primarySelection && primaryCatalog && (
                  <div className="form-field form-full">
                    <label htmlFor="booking-project-desc">
                      Project description (optional)
                    </label>
                    <textarea
                      id="booking-project-desc"
                      rows={2}
                      maxLength={2000}
                      placeholder={primaryCatalog.placeholders.description}
                      value={primarySelection.description}
                      onChange={(e) =>
                        updateService(primaryCatalog.id, (curr) => ({
                          ...curr,
                          description: e.target.value,
                        }))
                      }
                    />
                  </div>
                )}

                <div className="form-field form-full">
                  <label htmlFor="booking-notes">
                    Additional notes (optional)
                  </label>
                  <textarea
                    id="booking-notes"
                    rows={2}
                    maxLength={2500}
                    placeholder="Any links, deadlines, or extra context for your quotation..."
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
                  respond to your enquiry. See our{" "}
                  <Link href="/privacy-policy">
                    <u>Privacy Policy</u>
                  </Link>
                  .
                </p>
              </form>
            </div>

            {/* Right Column: Review & Confirm */}
            <aside
              className="booking-summary-aside"
              aria-label="Booking confirmation summary"
            >
              <div className="booking-summary-card">
                <div className="summary-head">
                  <span className="eyebrow">FINAL SUMMARY</span>
                  <span className="summary-count">
                    {estimate.lines.length} service
                    {estimate.lines.length > 1 ? "s" : ""}
                  </span>
                </div>

                <ul className="summary-lines">
                  {estimate.lines.map((line) => {
                    const customLabels = getCustomQuoteLabels(line.serviceId);
                    return (
                      <li key={line.serviceId} className="summary-line">
                        <div>
                          <strong>{line.title}</strong>
                          <small>
                            {line.packageLabel} &bull; {line.quantityLabel} &bull;{" "}
                            {line.timeline}
                          </small>
                          {line.features.length > 0 && (
                            <small>
                              + {line.features.map((f) => f.label).join(", ")}
                            </small>
                          )}
                          {customLabels.length > 0 && (
                            <small className="summary-to-quote">
                              To be quoted: {customLabels.join(", ")}
                            </small>
                          )}
                        </div>
                        <div className="summary-line-right">
                          <span>
                            {formatPrice(line.subtotal)}
                            {line.priceSuffix}
                          </span>
                        </div>
                      </li>
                    );
                  })}
                </ul>

                {additionalAmountCheck.value > 0 && (
                  <div className="summary-budget-compare">
                    <div className="summary-compare-row">
                      <span>Service Estimate</span>
                      <span>{formatPrice(estimate.estimatedTotal)}</span>
                    </div>
                    <div className="summary-compare-row">
                      <span>Additional Amount (Customer)</span>
                      <strong>
                        +{formatPrice(additionalAmountCheck.value)}
                      </strong>
                    </div>
                  </div>
                )}

                <div className="summary-total-row">
                  <div>
                    <span>
                      {additionalAmountCheck.value > 0
                        ? "Updated Estimated Total"
                        : "Our Estimated Package Price"}
                    </span>
                    <small>
                      {additionalAmountCheck.value > 0
                        ? "Your additional amount is included in your estimated budget. Final project pricing will be discussed and confirmed with you before work begins."
                        : ESTIMATE_CONFIRMATION_NOTE}
                    </small>
                  </div>
                  <strong>{formatPrice(updatedEstimatedTotal)}</strong>
                </div>

                <div className="summary-budget-compare">
                  {resolvedClientBudget && (
                    <div className="summary-compare-row">
                      <span>Your Expected Budget (Target)</span>
                      <strong>{resolvedClientBudget}</strong>
                    </div>
                  )}
                  <div className="summary-compare-row">
                    <span>Final Confirmed Quotation</span>
                    <span>Confirmed by AGENDADO</span>
                  </div>
                </div>

                <div className="summary-policy-box">
                  <p className="summary-disclaimer">
                    {ADDITIONAL_CHARGES_POLICY}
                  </p>
                  <p className="summary-disclaimer">
                    {THIRD_PARTY_CHARGES_POLICY}
                  </p>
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
                  type="submit"
                  form="booking-enquiry-form"
                  className="booking-fallback-btn"
                  disabled={!configured || submitting || Boolean(successData)}
                >
                  {submitting
                    ? "Confirming booking…"
                    : "Confirm & send enquiry"}
                  <ArrowUpRight size={16} />
                </button>
              </div>
            </aside>

            {/* Mobile Sticky Bottom Action Bar */}
            <div className="booking-mobile-sticky-bar">
              <div>
                <small>
                  Est. {formatPrice(updatedEstimatedTotal)}
                  {totalCustomQuoteCount > 0 ? " + Quote" : ""}
                </small>
                <strong>Ready to send?</strong>
              </div>
              <button
                type="submit"
                form="booking-enquiry-form"
                className="booking-sticky-cta"
                disabled={!configured || submitting || Boolean(successData)}
              >
                {submitting ? "Sending…" : "Confirm Booking"}
                <ArrowUpRight size={16} />
              </button>
            </div>
          </motion.div>
        )}

        {/* ── STAGE 4: BOOKING SUCCESS & RECEIPT ── */}
        {stage === "success" && successData && (
          <motion.div
            key="stage-success"
            initial={reducedMotion ? false : { opacity: 0, y: 20, scale: 0.99 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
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
                        {retryingEmail
                          ? "Retrying email…"
                          : "Retry sending email"}
                      </button>
                    )}
                    {retryEmailMessage && (
                      <small className="receipt-retry-msg">
                        {retryEmailMessage}
                      </small>
                    )}
                  </div>
                )}
              </div>

              {/* Selected services summary */}
              <div className="receipt-breakdown">
                <h3>Booked services &amp; initial estimate</h3>
                <ul>
                  {successData.lines.map((line) => (
                    <li key={line.serviceId}>
                      <div>
                        <strong>{line.title}</strong>
                        <span>
                          Base {formatPrice(line.startingPrice)} &bull;{" "}
                          {line.packageLabel} &bull; {line.quantityLabel} &bull;{" "}
                          {line.timeline}
                        </span>
                        {line.features.length > 0 && (
                          <span className="receipt-addons">
                            Add-ons:{" "}
                            {line.features.map((f) => f.label).join(", ")}
                          </span>
                        )}
                        {line.specialRequirements && (
                          <span className="receipt-addons">
                            Requirements: {line.specialRequirements}
                          </span>
                        )}
                      </div>
                      <strong>
                        {formatPrice(line.subtotal)}
                        {line.priceSuffix}
                      </strong>
                    </li>
                  ))}
                </ul>

                {successData.additionalAmount > 0 && (
                  <div className="receipt-budget-row">
                    <span>Service Estimate + Customer Additional Amount</span>
                    <span>
                      {formatPrice(successData.serviceEstimateTotal)} +{" "}
                      {formatPrice(successData.additionalAmount)}
                    </span>
                  </div>
                )}
                <div className="receipt-total-row">
                  <span>
                    {successData.additionalAmount > 0
                      ? "Updated Estimated Total (INR)"
                      : "Our Estimated Package Price (INR)"}
                  </span>
                  <strong>{formatPrice(successData.estimatedTotal)}</strong>
                </div>
                {successData.additionalAmount > 0 && (
                  <p className="qty-hint" style={{ marginTop: "6px" }}>
                    Your additional amount is included in your estimated budget.
                    Final project pricing will be discussed and confirmed with
                    you before work begins.
                  </p>
                )}
                {successData.clientBudget && (
                  <div className="receipt-budget-row">
                    <span>Your Expected Budget (Target)</span>
                    <strong>{successData.clientBudget}</strong>
                  </div>
                )}

                <div className="summary-policy-box">
                  <p className="summary-disclaimer">{QUOTATION_DISCLAIMER}</p>
                  <p className="summary-disclaimer">
                    {ADDITIONAL_CHARGES_POLICY}
                  </p>
                  <p className="summary-disclaimer">
                    {THIRD_PARTY_CHARGES_POLICY}
                  </p>
                </div>
              </div>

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
                    : "Download PDF Quotation"}
                  <span>
                    <Download size={18} />
                  </span>
                </button>

                {whatsappUrl() && (
                  <a
                    href={whatsappUrl() ?? undefined}
                    target="_blank"
                    rel="noreferrer"
                    className="stage-back-btn"
                  >
                    Chat on WhatsApp <ArrowUpRight size={16} />
                  </a>
                )}

                <a
                  href={`mailto:${site.email}?subject=${encodeURIComponent(`Booking ${successData.bookingReference}`)}`}
                  className="stage-back-btn"
                >
                  Email AGENDADO <ArrowUpRight size={16} />
                </a>

                <button
                  type="button"
                  className="stage-back-btn"
                  onClick={handleResetBooking}
                >
                  Book another project
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
