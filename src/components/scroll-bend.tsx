"use client";

import { useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  motion,
  useReducedMotion,
  useScroll,
  useTransform,
} from "framer-motion";
import { ArrowUpRight } from "lucide-react";
import { ScrollText } from "@/components/scroll-text";

/**
 * Scroll-Bend Section
 * Faithful adaptation of the Scroll Bend Framer component for AGENDADO's
 * "WHAT WE DO / Less busywork. More business." narrative.
 */
export function ScrollBendSection() {
  const reducedMotion = useReducedMotion();

  const heroTrackRef = useRef<HTMLDivElement>(null);
  const fullBleedRef = useRef<HTMLDivElement>(null);
  const darkSwapRef = useRef<HTMLDivElement>(null);
  const bannerRef = useRef<HTMLDivElement>(null);

  // Stage 1: Sticky header + rising padded curved media
  const { scrollYProgress: heroProgress } = useScroll({
    target: heroTrackRef,
    offset: ["start start", "end end"],
  });

  const paddedTopCurve = useTransform(
    heroProgress,
    [0, 0.45, 0.85],
    [
      "M 0 0 L 1200 0 L 1200 72 Q 600 18 0 72 Z",
      "M 0 0 L 1200 0 L 1200 110 Q 600 -24 0 110 Z",
      "M 0 0 L 1200 0 L 1200 64 Q 600 22 0 64 Z",
    ]
  );

  const paddedBottomCurve = useTransform(
    heroProgress,
    [0.2, 0.65, 1],
    [
      "M 0 120 L 1200 120 L 1200 72 Q 600 105 0 72 Z",
      "M 0 120 L 1200 120 L 1200 32 Q 600 118 0 32 Z",
      "M 0 120 L 1200 120 L 1200 18 Q 600 116 0 18 Z",
    ]
  );

  const paddedImgScale = useTransform(heroProgress, [0, 1], [1.12, 1]);
  const pillOpacity = useTransform(heroProgress, [0, 0.18], [1, 0]);
  const stickyTextOpacity = useTransform(heroProgress, [0.55, 0.9], [1, 0.2]);

  // Stage 3: Full-bleed monochrome curved band
  const { scrollYProgress: bleedProgress } = useScroll({
    target: fullBleedRef,
    offset: ["start end", "end start"],
  });

  const bleedTopCurve = useTransform(
    bleedProgress,
    [0, 0.5, 1],
    [
      "M 0 0 L 1200 0 L 1200 18 Q 600 118 0 18 Z",
      "M 0 0 L 1200 0 L 1200 14 Q 600 92 0 14 Z",
      "M 0 0 L 1200 0 L 1200 22 Q 600 48 0 22 Z",
    ]
  );

  const bleedBottomCurve = useTransform(
    bleedProgress,
    [0, 0.5, 1],
    [
      "M 0 120 L 1200 120 L 1200 68 Q 600 118 0 68 Z",
      "M 0 120 L 1200 120 L 1200 48 Q 600 118 0 48 Z",
      "M 0 120 L 1200 120 L 1200 24 Q 600 114 0 24 Z",
    ]
  );

  const bleedImgY = useTransform(bleedProgress, [0, 1], ["-6%", "6%"]);

  // Stage 4: Dark cross-fade copy + CTA
  const { scrollYProgress: darkProgress } = useScroll({
    target: darkSwapRef,
    offset: ["start start", "end end"],
  });

  const firstCopyOpacity = useTransform(darkProgress, [0, 0.35, 0.5], [1, 1, 0]);
  const firstCopyY = useTransform(darkProgress, [0.35, 0.5], [0, -20]);
  const secondCopyOpacity = useTransform(
    darkProgress,
    [0.45, 0.62, 1],
    [0, 1, 1]
  );
  const secondCopyY = useTransform(darkProgress, [0.45, 0.62], [22, 0]);

  // Stage 5: Symmetrical lens/barrel CTA banner
  const { scrollYProgress: bannerProgress } = useScroll({
    target: bannerRef,
    offset: ["start end", "center center"],
  });

  const bannerScale = useTransform(bannerProgress, [0, 1], [0.92, 1]);

  if (reducedMotion) {
    return (
      <section className="section bend-reduced" aria-label="What we do">
        <span className="eyebrow">WHAT WE DO</span>
        <ScrollText lines={["LESS BUSYWORK.", "MORE BUSINESS."]} />
        <ScrollText
          as="p"
          lines={[
            "We build websites that attract customers, automate everyday tasks and help your brand reach the right people.",
          ]}
        />
        <Link className="button button-dark" href="/about">
          Meet Agendado
          <span>
            <ArrowUpRight size={20} />
          </span>
        </Link>
      </section>
    );
  }

  return (
    <div className="bend-wrapper">
      {/* ── STAGE 1: STICKY INTRO + RISING PADDED CURVED IMAGE ── */}
      <section ref={heroTrackRef} className="bend-hero-track">
        <motion.div
          className="bend-sticky-hero"
          style={{ opacity: stickyTextOpacity }}
        >
          <span className="eyebrow">WHAT WE DO</span>
          <ScrollText lines={["LESS BUSYWORK.", "MORE BUSINESS."]} />
          <ScrollText
            as="p"
            lines={[
              "We build websites that attract customers, automate everyday tasks and help your brand reach the right people.",
            ]}
          />
          <motion.span className="bend-pill" style={{ opacity: pillOpacity }}>
            SCROLL TO BEND
          </motion.span>
        </motion.div>

        <div className="bend-padded-stage">
          <div className="bend-padded-frame">
            <motion.div
              className="bend-media-inner"
              style={{ scale: paddedImgScale }}
            >
              <Image
                src="/packages/pro.jpg"
                alt="Agendado web & growth systems"
                fill
                sizes="(max-width: 768px) 94vw, 88vw"
                className="bend-img"
                style={{ objectPosition: "center 44%" }}
              />
              <div className="bend-scrim" />
            </motion.div>

            {/* Top Convex Arch Cap (#fbfeeb) */}
            <svg
              viewBox="0 0 1200 120"
              preserveAspectRatio="none"
              className="bend-cap bend-cap-top"
              aria-hidden="true"
            >
              <motion.path d={paddedTopCurve} fill="#fbfeeb" />
            </svg>

            {/* Bottom Concave Exit Arch Cap (#fbfeeb) */}
            <svg
              viewBox="0 0 1200 120"
              preserveAspectRatio="none"
              className="bend-cap bend-cap-bottom"
              aria-hidden="true"
            >
              <motion.path d={paddedBottomCurve} fill="#fbfeeb" />
            </svg>

            <div className="bend-overlay-title">
              <h3>WEBSITES THAT CONVERT</h3>
            </div>
          </div>
        </div>
      </section>

      {/* ── STAGE 2: EDITORIAL TRANSITION COPY ── */}
      <section className="bend-editorial">
        <ScrollText
          as="p"
          lines={[
            "Start with a strong digital foundation, then scale your website, content, and automation until every enquiry converts.",
          ]}
        />
      </section>

      {/* ── STAGE 3: FULL-WIDTH MONOCHROME CURVED MEDIA (NO PADDING) ── */}
      <section ref={fullBleedRef} className="bend-bleed-section">
        <div className="bend-bleed-frame">
          <motion.div className="bend-media-inner" style={{ y: bleedImgY }}>
            <Image
              src="/packages/30-day-challenge.jpg"
              alt="Agendado automation & content engine"
              fill
              sizes="100vw"
              className="bend-img bend-img-mono"
              style={{ objectPosition: "center 72%" }}
            />
            <div className="bend-scrim bend-scrim-strong" />
          </motion.div>

          {/* Top Concave Dip Cap (#fbfeeb) */}
          <svg
            viewBox="0 0 1200 120"
            preserveAspectRatio="none"
            className="bend-cap bend-cap-top"
            aria-hidden="true"
          >
            <motion.path d={bleedTopCurve} fill="#fbfeeb" />
          </svg>

          {/* Bottom Convex Bulge into #1a1a1a */}
          <svg
            viewBox="0 0 1200 120"
            preserveAspectRatio="none"
            className="bend-cap bend-cap-bottom"
            aria-hidden="true"
          >
            <motion.path d={bleedBottomCurve} fill="#1a1a1a" />
          </svg>

          <div className="bend-overlay-title">
            <h3>AUTOMATION IN MOTION</h3>
          </div>
        </div>
      </section>

      {/* ── STAGE 4: DARK CROSS-FADING COPY & LIME CTA ── */}
      <section ref={darkSwapRef} className="bend-dark-track">
        <div className="bend-dark-sticky">
          <motion.div
            className="bend-dark-copy"
            style={{ opacity: firstCopyOpacity, y: firstCopyY }}
          >
            <p>
              Your website, marketing and automation should work together as
              one connected system.
            </p>
          </motion.div>

          <motion.div
            className="bend-dark-copy"
            style={{ opacity: secondCopyOpacity, y: secondCopyY }}
          >
            <p>Less busywork. More business. Built around your goals.</p>
            <Link className="bend-cta-btn" href="/about">
              Meet Agendado
              <ArrowUpRight size={17} />
            </Link>
          </motion.div>
        </div>
      </section>

      {/* ── STAGE 5: BARREL / LENS-CURVED CTA BANNER ── */}
      <section ref={bannerRef} className="bend-banner-section">
        <motion.div
          className="bend-banner-frame"
          style={{ scale: bannerScale }}
        >
          <Link href="/contact" className="bend-banner-link">
            <div className="bend-media-inner">
              <Image
                src="/packages/advanced.jpg"
                alt="Build your digital system with Agendado"
                fill
                sizes="(max-width: 768px) 94vw, 88vw"
                className="bend-img"
                style={{ objectPosition: "center 72%" }}
              />
              <div className="bend-scrim bend-scrim-warm" />
            </div>

            {/* Symmetrical Lens Top Convex Cap (#1a1a1a) */}
            <svg
              viewBox="0 0 1200 120"
              preserveAspectRatio="none"
              className="bend-cap bend-cap-top"
              aria-hidden="true"
            >
              <path
                d="M 0 0 L 1200 0 L 1200 84 Q 600 -18 0 84 Z"
                fill="#1a1a1a"
              />
            </svg>

            {/* Symmetrical Lens Bottom Convex Cap (#1a1a1a) */}
            <svg
              viewBox="0 0 1200 120"
              preserveAspectRatio="none"
              className="bend-cap bend-cap-bottom"
              aria-hidden="true"
            >
              <path
                d="M 0 120 L 1200 120 L 1200 36 Q 600 138 0 36 Z"
                fill="#1a1a1a"
              />
            </svg>

            <div className="bend-overlay-title">
              <h3>START YOUR PROJECT</h3>
            </div>
          </Link>
        </motion.div>
      </section>
    </div>
  );
}
