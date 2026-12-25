import Link from "next/link";
import { ArrowUpRight, ArrowRight, MessageCircle } from "lucide-react";

import {
  navigation,
  services,
  processSteps,
  whatsappUrl,
} from "@/lib/site";

import { Logo, Reveal } from "@/components/interactive";
import { ServiceArtwork } from "@/components/artwork";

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
              <h3>{service.title}</h3>
              <p>{service.description}</p>
            </div>
          </Link>
        </Reveal>
      ))}
    </div>
  );
}

export function ProcessSection() {
  return (
    <section className="section process-section" id="process">
      <div className="section-heading">
        <div>
          <span className="eyebrow">HOW WE WORK</span>
          <h2>
            From idea<br />to launch.
          </h2>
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

        <h2>
          Let&apos;s build
          <br />
          what&apos;s next<span>.</span>
        </h2>

        <p>Tell us what you want to achieve.</p>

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

          {whatsapp && (
            <a href={whatsapp} target="_blank" rel="noreferrer">
              WhatsApp ↗
            </a>
          )}
        </div>
      </div>

      <div className="footer-bottom">
        <span>© {new Date().getFullYear()} AGENDADO</span>

        <Link href="/privacy-policy">Privacy Policy</Link>
      </div>
    </footer>
  );
}
