"use client";

import { useRef, useState } from "react";
import Link from "next/link";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

import {
  ArrowUpRight,
  LoaderCircle,
  CheckCircle2,
} from "lucide-react";

import { leadSchema, type LeadInput } from "@/lib/lead-schema";
import { services, whatsappUrl } from "@/lib/site";

export function EnquiryForm({
  initialService,
  configured,
}: {
  initialService: string;
  configured: boolean;
}) {
  const [submitted, setSubmitted] = useState(false);
  const [selected, setSelected] = useState(initialService);

  const [error, setError] = useState("");
  const submittingRef = useRef(false);

  const validInitial =
    services.some((item) => item.id === initialService) ||
    ["multiple", "not-sure"].includes(initialService);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LeadInput>({
    resolver: zodResolver(leadSchema),
    defaultValues: {
      name: "",
      business: "",
      email: "",
      whatsapp: "",
      service: validInitial ? initialService : "",
      budget: "",
      description: "",
      website: "",
    },
  });

  async function submit(values: LeadInput) {
    if (submittingRef.current || submitted) return;

    submittingRef.current = true;
    setError("");

    try {
      const response = await fetch("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });

      const payload = (await response.json().catch(() => null)) as {
        error?: string;
        success?: boolean;
      } | null;

      if (!response.ok || !payload?.success) {
        if (response.status === 429) {
          setError(
            "Too many enquiries were submitted. Please try again later."
          );
          return;
        }

        setError(
          payload?.error ||
            "Your enquiry could not be saved. Please try again."
        );
        return;
      }

      setSelected(values.service);
      setSubmitted(true);
    } catch {
      setError(
        "Connection interrupted. Please check your internet and try again."
      );
    } finally {
      submittingRef.current = false;
    }
  }

  if (submitted) {
    const whatsapp = whatsappUrl(selected);

    return (
      <div className="success-panel" role="status">
        <CheckCircle2 size={45} color="#DCFE50" />

        <h3>Enquiry received.</h3>

        <p>
          Thank you for telling us about your project. Your enquiry
          has been saved.
        </p>

        {whatsapp && (
          <a
            href={whatsapp}
            className="button button-lime"
            target="_blank"
            rel="noreferrer"
          >
            Follow up on WhatsApp
            <ArrowUpRight />
          </a>
        )}
      </div>
    );
  }

  return (
    <form
      className="enquiry-form"
      onSubmit={handleSubmit(submit)}
      noValidate
    >
      {(
        [
          ["name", "Your name", "text", "name"],
          ["business", "Business name (optional)", "text", "organization"],
          ["email", "Email address", "email", "email"],
          ["whatsapp", "WhatsApp number", "tel", "tel"],
        ] as const
      ).map(([name, label, type, autocomplete]) => (
        <div key={name} className="form-field">
          <label htmlFor={name}>{label}</label>

          <input
            id={name}
            type={type}
            autoComplete={autocomplete}
            aria-invalid={Boolean(errors[name])}
            aria-describedby={`${name}-error`}
            {...register(name)}
          />

          {errors[name] && (
            <span
              id={`${name}-error`}
              className="form-error"
              role="alert"
            >
              {errors[name]?.message}
            </span>
          )}
        </div>
      ))}

      <div className="form-field form-full">
        <label htmlFor="service">Service required</label>

        <select
          id="service"
          aria-invalid={Boolean(errors.service)}
          aria-describedby="service-error"
          {...register("service")}
        >
          <option value="">Select a service</option>

          {services.map((service) => (
            <option key={service.id} value={service.id}>
              {service.title}
            </option>
          ))}

          <option value="multiple">Multiple services</option>
          <option value="not-sure">Not sure yet</option>
        </select>

        {errors.service && (
          <span id="service-error" className="form-error" role="alert">
            {errors.service.message}
          </span>
        )}
      </div>

      <div className="form-field form-full">
        <label htmlFor="budget">Approximate budget</label>

        <input
          id="budget"
          placeholder="Amount and currency, or Not sure"
          aria-invalid={Boolean(errors.budget)}
          aria-describedby="budget-error"
          {...register("budget")}
        />

        {errors.budget && (
          <span id="budget-error" className="form-error" role="alert">
            {errors.budget.message}
          </span>
        )}
      </div>

      <div className="form-field form-full">
        <label htmlFor="description">Tell us about your project</label>

        <textarea
          id="description"
          rows={6}
          maxLength={4000}
          placeholder="What would you like to achieve?"
          aria-invalid={Boolean(errors.description)}
          aria-describedby="description-error"
          {...register("description")}
        />

        {errors.description && (
          <span
            id="description-error"
            className="form-error"
            role="alert"
          >
            {errors.description.message}
          </span>
        )}
      </div>

      <div
        aria-hidden="true"
        style={{ position: "absolute", left: "-10000px" }}
      >
        <label htmlFor="website">Website</label>
        <input
          id="website"
          tabIndex={-1}
          autoComplete="off"
          {...register("website")}
        />
      </div>

      <p className="form-hint form-full">
        Your information will be used to respond to your enquiry.
        See our <Link href="/privacy-policy"><u>Privacy Policy</u></Link>.
      </p>

      {!configured && (
        <p className="form-error form-full" role="status">
          Online enquiries are not available yet.
        </p>
      )}

      {error && (
        <p className="form-error form-full" role="alert">
          {error}
        </p>
      )}

      <button
        type="submit"
        className="button button-lime form-full"
        disabled={isSubmitting || !configured}
      >
        {isSubmitting ? "Sending enquiry…" : "Send my enquiry"}

        <span>
          {isSubmitting ? (
            <LoaderCircle className="animate-spin" size={20} />
          ) : (
            <ArrowUpRight size={20} />
          )}
        </span>
      </button>
    </form>
  );
}
