import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Check, ArrowUpRight } from "lucide-react";

import {
  services,
  site,
  whatsappUrl,
} from "@/lib/site";

import { getProjects } from "@/lib/projects";

import {
  AdditionalChargesPolicy,
  CTA,
  ClosingCTA,
  ProcessSection,
  ServiceCards,
} from "@/components/sections";

import { ServiceArtwork } from "@/components/artwork";
import { Portfolio } from "@/components/portfolio";
import { BookingFlow } from "@/components/booking-flow";
import { PricingAndOffersShowcase } from "@/components/pricing-offers";
import { ScrollText } from "@/components/scroll-text";

type Props = {
  params: Promise<{ slug: string[] }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

const pages: Record<string, { title: string; description: string }> = {
  services: {
    title: "Services",
    description:
      "Explore website development, social media management, AI automation and portfolio websites.",
  },
  work: {
    title: "Our Work",
    description:
      "Explore AGENDADO's published projects and original studio demonstrations.",
  },
  about: {
    title: "About Agendado",
    description:
      "A digital growth and automation studio focused on practical business outcomes.",
  },
  process: {
    title: "Our Process",
    description:
      "Discover how we plan, create and launch digital projects.",
  },
  pricing: {
    title: "Pricing & Project Estimates",
    description:
      "Request a project estimate tailored to your business.",
  },
  contact: {
    title: "Contact",
    description:
      "Tell AGENDADO about your next website, automation or marketing project.",
  },
  "privacy-policy": {
    title: "Privacy Policy",
    description:
      "Learn how AGENDADO handles information submitted through this website.",
  },
};

export async function generateMetadata({
  params,
}: Props): Promise<Metadata> {
  const { slug } = await params;
  const path = slug.join("/");

  let page = pages[path];

  if (slug[0] === "services" && slug.length === 2) {
    const service = services.find((item) => item.id === slug[1]);

    if (service) {
      page = {
        title: service.title,
        description: service.description,
      };
    }
  }

  if (slug[0] === "work" && slug.length === 2) {
    const projects = await getProjects();
    const project = projects.find((item) => item.slug === slug[1]);

    if (project) {
      page = {
        title: project.title,
        description: project.overview,
      };
    }
  }

  if (!page) return { title: "Page not found" };

  return {
    title: page.title,
    description: page.description,
    ...(site.url
      ? { alternates: { canonical: `${site.url}/${path}` } }
      : {}),
    openGraph: {
      title: `${page.title} | AGENDADO`,
      description: page.description,
      images: [
        {
          url: "/logo.jpeg",
          width: 1024,
          height: 1024,
          alt: "AGENDADO — Digital Growth & Automation Studio",
        },
      ],
    },
  };
}

function Intro({
  label,
  title,
  description,
  children,
}: {
  label: string;
  title: string;
  description: string;
  children?: React.ReactNode;
}) {
  return (
    <section className="inner-hero">
      <span className="eyebrow">{label}</span>
      <h1>{title}</h1>
      <p>{description}</p>
      {children}
    </section>
  );
}

export default async function Page({ params, searchParams }: Props) {
  const { slug } = await params;
  const query = await searchParams;
  const path = slug.join("/");

  if (slug[0] === "services" && slug.length === 2) {
    const index = services.findIndex((item) => item.id === slug[1]);

    if (index < 0) notFound();

    const service = services[index];
    const whatsapp = whatsappUrl(service.id);

    return (
      <main>
        <Intro
          label={`${service.number} / ${service.title.toUpperCase()}`}
          title={service.headline}
          description={service.description}
        >
          <div className="actions">
            <CTA
              label={service.cta}
              href={`/contact?service=${service.id}`}
            />

            {whatsapp && (
              <a
                className="text-link"
                href={whatsapp}
                target="_blank"
                rel="noreferrer"
              >
                WhatsApp <ArrowUpRight />
              </a>
            )}
          </div>
        </Intro>

          <section className="section service-detail-grid">
          <div>
            <span className="eyebrow">{service.priceLabel}</span>
            <ScrollText lines={[`${service.title} —`, "What's Included"]} />

            <ul className="deliverables">
              {service.items.map((item) => (
                <li key={item}>
                  <Check size={20} />
                  {item}
                </li>
              ))}
            </ul>

            {"note" in service && service.note && (
              <p className="service-package-note">{service.note}</p>
            )}

            <AdditionalChargesPolicy compact />
          </div>

          <div className="detail-art">
            <ServiceArtwork index={index} />
          </div>
        </section>

        <ProcessSection />
        <ClosingCTA />
      </main>
    );
  }

  if (slug[0] === "work" && slug.length === 2) {
    const projects = await getProjects();
    const project = projects.find((item) => item.slug === slug[1]);

    if (!project) notFound();

    return (
      <main>
        <Intro
          label={`${project.category} / ${project.project_type}`}
          title={project.title}
          description={project.overview}
        />

        <section className="section content-page">
          <div className="project-image">
            <Image
              src={project.cover_image}
              alt={`${project.title} website`}
              fill
              sizes="100vw"
            />
          </div>

          <h3>The challenge</h3>
          <p>{project.challenge}</p>

          <h3>Our solution</h3>
          <p>{project.solution}</p>

          <h3>Key features</h3>

          <ul className="deliverables">
            {project.features.map((feature) => (
              <li key={feature}>
                <Check size={20} />
                {feature}
              </li>
            ))}
          </ul>

          {project.live_url?.startsWith("https://") && (
            <a
              href={project.live_url}
              className="text-link"
              target="_blank"
              rel="noreferrer"
            >
              Visit live website <ArrowUpRight />
            </a>
          )}
        </section>

        <ClosingCTA />
      </main>
    );
  }

  switch (path) {
    case "services":
      return (
        <main>
          <Intro
            label="OUR SERVICES"
            title="Everything works better together."
            description="Choose the digital services your business needs, individually or as one connected project."
          />

          <section className="section">
            <ServiceCards />
            <div style={{ marginTop: "2.5rem" }}>
              <AdditionalChargesPolicy />
            </div>
          </section>

          <ClosingCTA />
        </main>
      );

    case "work":
      return (
        <main>
          <Intro
            label="EXPLORE THE STUDIO"
            title="See what we build."
            description="Explore our published work and clearly labelled studio demonstrations."
          />

          <section className="section work-section">
            <Portfolio />
          </section>

          <ClosingCTA />
        </main>
      );

    case "about":
      return (
        <main>
          <Intro
            label="ABOUT AGENDADO"
            title="Digital work with a business purpose."
            description="AGENDADO is a digital growth and automation studio for businesses that want a stronger online presence and simpler everyday operations."
          />

          <section className="section content-page">
            <ScrollText lines={["Good design should", "do something."]} />

            <ScrollText
              as="p"
              lines={[
                "A website should make your business easier to understand. Automation should give you time back. Marketing should help the right people discover what you offer.",
              ]}
            />

            <ScrollText as="h3" lines={["Who we work with"]} />

            <ScrollText
              as="p"
              lines={[
                "Small businesses, startups, local brands, entrepreneurs and growing service companies.",
              ]}
            />

            <ScrollText as="h3" lines={["What matters to us"]} />

            <ScrollText
              as="p"
              lines={[
                "Clear communication, purposeful design and practical digital solutions built around real business needs.",
              ]}
            />

            <CTA href="/services" label="Explore our services" dark />
          </section>

          <ClosingCTA />
        </main>
      );

    case "process":
      return (
        <main>
          <Intro
            label="OUR PROCESS"
            title="A clear path forward."
            description="Understand the work, agree on the scope and stay involved from the first conversation to launch."
          />

          <ProcessSection />
          <ClosingCTA />
        </main>
      );

    case "pricing":
      return (
        <main>
          <Intro
            label="PRICING & PACKAGES (INR)"
            title="Monthly growth packages & exclusive offers."
            description="Choose a monthly social media package, claim an exclusive launch offer, or request a custom project estimate."
          />

          <PricingAndOffersShowcase showPricingHeader={false} />

          <section className="section">
            <div className="section-heading">
              <div>
                <span className="eyebrow">CUSTOM PROJECT ESTIMATES</span>
                <ScrollText lines={["Individual service", "starting prices."]} />
              </div>
            </div>

            <div className="price-grid">
              {services.map((service) => (
                <article key={service.id} className="price-card">
                  <span className="eyebrow">
                    {service.number} / {service.priceLabel}
                  </span>
                  <h3>{service.title}</h3>
                  <div className="price-card-amount">{service.startingPrice}</div>
                  <p>{service.description}</p>

                  <ul className="price-card-inclusions">
                    {service.items.map((item) => (
                      <li key={item}>
                        <Check size={16} />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>

                  {"note" in service && service.note && (
                    <p className="price-card-note">{service.note}</p>
                  )}

                  <CTA
                    label="Book & customize"
                    href={`/contact?service=${service.id}`}
                  />
                </article>
              ))}
            </div>

            <div style={{ marginTop: "2.5rem" }}>
              <AdditionalChargesPolicy />
            </div>
          </section>

          <ClosingCTA />
        </main>
      );

    case "contact": {
      const selected =
        typeof query.service === "string" ? query.service : "";

      const whatsapp = whatsappUrl(selected);

      const configured = Boolean(
        (process.env.SUPABASE_URL &&
          process.env.SUPABASE_SERVICE_ROLE_KEY &&
          process.env.RATE_LIMIT_SECRET) ||
          (process.env.NODE_ENV !== "production" &&
            process.env.LEADS_LOCAL_FALLBACK === "true")
      );

      return (
        <main>
          <Intro
            label="BUILD YOUR PROJECT"
            title="Select & book your services."
            description="Choose the services you need, customize the scope, and confirm your estimated quotation in minutes."
          >
            {(whatsapp || site.email) && (
              <div className="actions">
                {whatsapp && (
                  <a
                    className="text-link"
                    href={whatsapp}
                    target="_blank"
                    rel="noreferrer"
                  >
                    Chat on WhatsApp <ArrowUpRight />
                  </a>
                )}

                {site.email && (
                  <a className="text-link" href={`mailto:${site.email}`}>
                    {site.email} <ArrowUpRight />
                  </a>
                )}
              </div>
            )}
          </Intro>

          <section className="section booking-section">
            <BookingFlow
              initialService={selected}
              configured={configured}
            />
          </section>
        </main>
      );
    }

    case "privacy-policy":
      return (
        <main>
          <Intro
            label="PRIVACY"
            title="Your information."
            description="How information submitted through this website is handled."
          />

          <section className="section content-page">
            <ScrollText lines={["Information", "we collect"]} />

            <p>
              When you send an enquiry, we collect the contact and
              project information you choose to provide, including
              your name, email, WhatsApp number and project requirements.
            </p>

            <ScrollText as="h3" lines={["How we use it"]} />

            <p>
              We use this information to respond to your enquiry,
              understand your requirements and discuss potential
              services.
            </p>

            <ScrollText as="h3" lines={["Service providers"]} />

            <p>
              The website may use Vercel for hosting, Supabase for
              enquiry storage and Resend for email notifications.
              WhatsApp links open a separate service governed by its
              own privacy terms.
            </p>

            <ScrollText as="h3" lines={["Security and retention"]} />

            <p>
              Access to enquiry data is restricted. We retain
              information for the period reasonably needed to handle
              enquiries and meet applicable obligations.
            </p>

            <ScrollText as="h3" lines={["Your choices"]} />

            <p>
              You may contact us to request access, correction or
              deletion of your information, subject to applicable law.
            </p>

            <Link href="/contact" className="text-link">
              Contact AGENDADO <ArrowUpRight />
            </Link>
          </section>
        </main>
      );

    default:
      notFound();
  }
}
