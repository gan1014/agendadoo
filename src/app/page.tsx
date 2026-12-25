import Link from "next/link";

import {
  ArrowUpRight,
  Layers3,
  Workflow,
  Sparkles,
  MoveUpRight,
} from "lucide-react";

import { Sculpture } from "@/components/artwork";

import {
  Reveal,
  ProblemSelector,
  ScrollControl,
} from "@/components/interactive";

import {
  CTA,
  ServiceCards,
  ClosingCTA,
  ProcessSection,
} from "@/components/sections";

import { Portfolio } from "@/components/portfolio";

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
            Websites, automation and digital marketing that turn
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

      <section className="section introduction">
        <Reveal>
          <span className="eyebrow">WHAT WE DO</span>

          <h2>
            Less busywork.
            <br />
            More business.
          </h2>

          <p>
            We build websites that attract customers, automate
            everyday tasks and help your brand reach the right people.
          </p>

          <CTA label="Meet Agendado" href="/about" dark />
        </Reveal>

        <div className="intro-art">
          <div className="orbit orbit-1" />
          <div className="orbit orbit-2" />
          <div className="orbit orbit-3" />

          <div className="intro-centre">
            <Sparkles size={50} />
          </div>

          <span className="intro-tag tag-1">Websites</span>
          <span className="intro-tag tag-2">Automation</span>
          <span className="intro-tag tag-3">Marketing</span>
        </div>
      </section>

      <section className="section services-section" id="services">
        <div className="section-heading">
          <Reveal>
            <span className="eyebrow">OUR SERVICES / 01 — 04</span>

            <h2>
              Four ways
              <br />
              to grow.
            </h2>
          </Reveal>

          <Link href="/services" className="text-link">
            All services <ArrowUpRight />
          </Link>
        </div>

        <ServiceCards />
      </section>

      <section className="section problem-section">
        <Reveal>
          <span className="eyebrow">FIND YOUR SOLUTION</span>

          <h2>
            What&apos;s slowing
            <br />
            you down?
          </h2>
        </Reveal>

        <ProblemSelector />
      </section>

      <section className="section work-section" id="work">
        <div className="section-heading">
          <div>
            <span className="eyebrow">THE STUDIO IN ACTION</span>

            <h2>
              Explore
              <br />
              our work.
            </h2>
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

          <h2>
            Built around
            <br />
            your business.
          </h2>
        </Reveal>

        <div className="why-grid">
          <article className="why-main">
            <div className="connected-symbol" aria-hidden="true">
              <Workflow size={150} strokeWidth={1} />
            </div>

            <h3>One connected approach.</h3>

            <p>
              Your website, marketing and automation should work
              together.
            </p>
          </article>

          <article>
            <span>01 / CLARITY</span>

            <h3>Clear communication.</h3>

            <p>Understand what we&apos;re building and why it matters.</p>
          </article>

          <article className="why-wine">
            <span>02 / DESIGN</span>

            <h3>Design with purpose.</h3>

            <p>Every interaction should help your customers take action.</p>
          </article>

          <article>
            <span>03 / FLEXIBILITY</span>

            <h3>Room to grow.</h3>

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
          <h2>Start with what you need.</h2>

          <p>
            Choose a single service or combine several into one project.
          </p>
        </div>

        <CTA
          href="/pricing"
          label="Get a project estimate"
          dark
        />
      </section>

      <ClosingCTA />
    </main>
  );
}
