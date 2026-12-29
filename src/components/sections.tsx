import Link from "next/link";
import { ArrowUpRight, ArrowRight, MessageCircle } from "lucide-react";

import {
  navigation,
  services,
  site,
  processSteps,
  whatsappUrl,
} from "@/lib/site";

import {
  ADDITIONAL_CHARGES_POLICY,
  THIRD_PARTY_CHARGES_POLICY,
} from "@/lib/booking-catalog";

import { Logo, Reveal } from "@/components/interactive";
import { ServiceArtwork } from "@/components/artwork";
import { ScrollText } from "@/components/scroll-text";
import { FooterFuseWordmark } from "@/components/footer-wordmark";

export function CTA({
  label = "Let's build something",
  href = "/contact",
  dark = false,
}: {
  label?: string;
  href?: string;
  dark?: boolean;
}) {
  return (
    <Link
      className={`button ${dark ? "button-dark" : "button-lime"}`}
      href={href}
    >
      {label}
      <span>
        <ArrowUpRight size={21} />
      </span>
    </Link>
  );
}

export function ServiceCards() {
  return (
    <div className="service-grid">
      {services.map((service, index) => (
        <Reveal key={service.id} className="service-wrapper">
          <Link
            className={`service-card service-${index}`}
            href={`/services/${service.id}`}
          >
            <div className="corner-cut">
              <span>
                <ArrowUpRight size={24} />
              </span>
            </div>

            <span className="service-number">{service.number} / 04</span>

            <ServiceArtwork index={index} />

            <div className="service-copy">
              <span className="service-price-pill">{service.priceLabel}</span>
              <h3>{service.title}</h3>
              <p>{service.description}</p>
            </div>
          </Link>
        </Reveal>
      ))}
    </div>
  );
}

export function AdditionalChargesPolicy({
  compact = false,
}: {
  compact?: boolean;
}) {
  return (
    <aside
      className={compact ? "policy-box policy-box-compact" : "policy-box"}
      aria-label="Additional requirements and charges policy"
    >
      <span className="eyebrow">ADDITIONAL REQUIREMENTS &amp; CHARGES</span>
      <p>{ADDITIONAL_CHARGES_POLICY}</p>
      <p className="policy-third-party">{THIRD_PARTY_CHARGES_POLICY}</p>
      <p className="policy-contact">
        Questions about custom requirements? Email us at{" "}
        <a href={`mailto:${site.email}`}>{site.email}</a>.
      </p>
    </aside>
  );
}

export function ProcessSection() {
  return (
    <section className="section process-section" id="process">
      <div className="section-heading">
        <div>
          <span className="eyebrow">HOW WE WORK</span>
          <ScrollText tone="light" lines={["From idea", "to launch."]} />
        </div>

        <Link href="/process" className="text-link">
          Our process <ArrowUpRight />
        </Link>
      </div>

      <div className="steps">
        {processSteps.map((step, index) => (
          <Reveal className="step" key={step.title}>
            <div className="step-number">
              0{index + 1}
              {index !== 3 && <ArrowRight size={25} />}
            </div>

            <h3>{step.title}</h3>
            <p>{step.description}</p>
          </Reveal>
        ))}
      </div>
    </section>
  );
}

export function ClosingCTA() {
  const whatsapp = whatsappUrl();

  return (
    <section className="closing-section">
      <Reveal>
        <span className="eyebrow">HAVE A PROJECT IN MIND?</span>

        <ScrollText tone="light" lines={["Let's build", "what's next."]} />

        <ScrollText
          as="p"
          tone="light"
          lines={["Tell us what you want to achieve."]}
        />

        <div className="actions">
          <CTA label="Start a project" />

          {whatsapp && (
            <a
              href={whatsapp}
              className="text-link"
              target="_blank"
              rel="noreferrer"
            >
              <MessageCircle size={20} /> Chat on WhatsApp
            </a>
          )}
        </div>
      </Reveal>

      <div className="closing-symbol" aria-hidden="true">
        <ArrowUpRight />
      </div>
    </section>
  );
}

export function Footer() {
  const whatsapp = whatsappUrl();

  return (
    <footer className="footer">
      <div className="footer-notch">
        <a href="#top" aria-label="Back to top">
          ↑
        </a>
      </div>

      <div className="footer-grid">
        <div>
          <Logo />
          <p>Digital Growth &<br />Automation Studio.</p>
        </div>

        <div>
          <h3>Explore</h3>
          {navigation.map((item) => (
            <Link key={item.href} href={item.href}>
              {item.label}
            </Link>
          ))}
        </div>

        <div>
          <h3>Services</h3>
          {services.map((item) => (
            <Link key={item.id} href={`/services/${item.id}`}>
              {item.short}
            </Link>
          ))}
        </div>

        <div>
          <h3>Connect</h3>
          <Link href="/contact">Contact us</Link>
          <a href={`mailto:${site.email}`}>{site.email}</a>

          {whatsapp && (
            <a href={whatsapp} target="_blank" rel="noreferrer">
              WhatsApp ↗
            </a>
          )}
        </div>
      </div>

      <FooterFuseWordmark />

      <div className="footer-bottom">
        <span>© {new Date().getFullYear()} AGENDADO</span>

        <Link href="/privacy-policy">Privacy Policy</Link>
      </div>
    </footer>
  );
}
