import Link from "next/link";

import {
  ArrowUpRight,
  Layers3,
  Workflow,
  MoveUpRight,
} from "lucide-react";

import { Sculpture } from "@/components/artwork";

import {
  Reveal,
  ProblemSelector,
  ScrollControl,
} from "@/components/interactive";

import { ScrollText } from "@/components/scroll-text";

import {
  CTA,
  ServiceCards,
  ClosingCTA,
  ProcessSection,
} from "@/components/sections";

import { Portfolio } from "@/components/portfolio";
import { PricingAndOffersShowcase } from "@/components/pricing-offers";
import { ShowreelSection } from "@/components/showreel";
import { ScrollBendSection } from "@/components/scroll-bend";

export default function HomePage() {
  return (
    <main>
      <section className="hero">
        <div className="hero-grid-lines" aria-hidden="true" />

        <div className="hero-copy">
          <div className="hero-kicker">
            <i />
            DIGITAL GROWTH & AUTOMATION STUDIO
          </div>

          <h1>
            Your business.
            <br />
            Smarter. Better.
            <br />
            <em>Growing.</em>
          </h1>

          <p>
            Websites, social media, AI automation and portfolio websites that turn
            attention into enquiries.
          </p>

          <CTA />
        </div>

        <div className="hero-art">
          <Sculpture />
        </div>

        <div className="hero-shortcuts">
          <Link href="/services/website-development">
            <Layers3 size={21} />
            <span>
              <small>01 / BUILD</small>
              Websites
            </span>
            <ArrowUpRight size={18} />
          </Link>

          <Link href="/services/ai-business-automation">
            <Workflow size={21} />
            <span>
              <small>02 / CONNECT</small>
              Automation
            </span>
            <ArrowUpRight size={18} />
          </Link>
        </div>

        <div className="hero-index">01 — 04</div>

        <ScrollControl />
      </section>

      <ScrollBendSection />

      <section className="section services-section" id="services">
        <div className="section-heading">
          <Reveal>
            <span className="eyebrow">OUR SERVICES / 01 — 04</span>

            <ScrollText lines={["Four ways", "to grow."]} />
          </Reveal>

          <Link href="/services" className="text-link">
            All services <ArrowUpRight />
          </Link>
        </div>

        <ServiceCards />
      </section>

      <ShowreelSection />

      <section className="section problem-section">
        <Reveal>
          <span className="eyebrow">FIND YOUR SOLUTION</span>

          <ScrollText
            tone="light"
            lines={["What's slowing", "you down?"]}
          />
        </Reveal>

        <ProblemSelector />
      </section>

      <section className="section work-section" id="work">
        <div className="section-heading">
          <div>
            <span className="eyebrow">THE STUDIO IN ACTION</span>

            <ScrollText
              tone="light"
              lines={["Explore", "our work."]}
            />
          </div>

          <Link href="/work" className="text-link">
            View portfolio <ArrowUpRight />
          </Link>
        </div>

        <Portfolio featured />
      </section>

      <section className="section why-section">
        <Reveal>
          <span className="eyebrow">WHY AGENDADO</span>

          <ScrollText lines={["Built around", "your business."]} />
        </Reveal>

        <div className="why-grid">
          <article className="why-main">
            <div className="connected-symbol" aria-hidden="true">
              <Workflow size={150} strokeWidth={1} />
            </div>

            <ScrollText as="h3" tone="light" lines={["One connected approach."]} />

            <p>
              Your website, marketing and automation should work
              together.
            </p>
          </article>

          <article>
            <span>01 / CLARITY</span>

            <ScrollText as="h3" lines={["Clear communication."]} />

            <p>Understand what we&apos;re building and why it matters.</p>
          </article>

          <article className="why-wine">
            <span>02 / DESIGN</span>

            <ScrollText as="h3" tone="light" lines={["Design with purpose."]} />

            <p>Every interaction should help your customers take action.</p>
          </article>

          <article>
            <span>03 / FLEXIBILITY</span>

            <ScrollText as="h3" lines={["Room to grow."]} />

            <p>A digital foundation that can evolve with your business.</p>
          </article>

          <Link className="why-link" href="/contact">
            <MoveUpRight size={38} />

            <h3>Discuss your goals.</h3>
          </Link>
        </div>
      </section>

      <ProcessSection />

      <section className="section estimate-section">
        <div>
          <span className="eyebrow">PROJECT ENQUIRIES</span>
          <ScrollText lines={["Start with what you need."]} />

          <ScrollText
            as="p"
            lines={[
              "Choose a single service or combine several into one project.",
            ]}
          />
        </div>

        <CTA
          href="/pricing"
          label="Get a project estimate"
          dark
        />
      </section>

      <PricingAndOffersShowcase showPricing={false} />

      <ClosingCTA />
    </main>
  );
}
