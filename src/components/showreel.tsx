"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import {
  motion,
  useReducedMotion,
  useScroll,
  useTransform,
} from "framer-motion";
import { ArrowUpRight, Check, Eye } from "lucide-react";

import {
  packageToBookable,
  PRICING_PACKAGES,
  type BookableItemSummary,
} from "@/lib/pricing-offers";
import { PackageModals } from "@/components/pricing-offers";

export function ShowreelSection() {
  const trackRef = useRef<HTMLDivElement>(null);
  const pillRef = useRef<HTMLDivElement>(null);
  const feedRef = useRef<HTMLDivElement>(null);
  const reducedMotion = useReducedMotion();

  const [detailItem, setDetailItem] = useState<BookableItemSummary | null>(null);
  const [bookingItem, setBookingItem] = useState<BookableItemSummary | null>(
    null
  );
  const [maxFeedShift, setMaxFeedShift] = useState(2200);
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    function measure() {
      const mobile = window.innerWidth <= 640;
      setIsMobile(mobile);

      const pillEl = pillRef.current;
      const feedEl = feedRef.current;
      if (!pillEl || !feedEl) return;

      const expandedHeight = mobile
        ? Math.min(520, window.innerHeight * 0.76)
        : Math.min(600, window.innerHeight * 0.76);
      const shift = Math.max(0, feedEl.scrollHeight - expandedHeight);
      setMaxFeedShift(shift);
    }

    measure();
    const ro = new ResizeObserver(measure);
    if (feedRef.current) ro.observe(feedRef.current);
    window.addEventListener("resize", measure, { passive: true });
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, []);

  const { scrollYProgress } = useScroll({
    target: trackRef,
    offset: ["start start", "end end"],
  });

  const bgColor = useTransform(
    scrollYProgress,
    [0.1, 0.24],
    ["#fbfeeb", "#1a1a1a"]
  );
  const labelColor = useTransform(
    scrollYProgress,
    [0.1, 0.24],
    ["#1a1a1a", "#fbfeeb"]
  );
  const leftX = useTransform(scrollYProgress, [0, 0.22], ["0vw", "-36vw"]);
  const rightX = useTransform(scrollYProgress, [0, 0.22], ["0vw", "36vw"]);
  const labelOpacity = useTransform(scrollYProgress, [0.08, 0.2], [1, 0]);

  const pillWidth = useTransform(
    scrollYProgress,
    [0, 0.22],
    [isMobile ? "112px" : "148px", isMobile ? "94vw" : "1040px"]
  );
  const pillHeight = useTransform(
    scrollYProgress,
    [0, 0.22],
    [isMobile ? "44px" : "52px", isMobile ? "520px" : "600px"]
  );
  const pillRadius = useTransform(
    scrollYProgress,
    [0, 0.22],
    ["999px", "26px"]
  );

  const feedY = useTransform(
    scrollYProgress,
    [0.22, 0.96],
    [0, -maxFeedShift]
  );
  const hintOpacity = useTransform(scrollYProgress, [0, 0.14], [0.65, 0]);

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

  if (reducedMotion) {
    return (
      <>
        <section
          className="section showreel-reduced"
          id="pricing"
          aria-label="Offer Zone — Monthly Growth Packages"
        >
          <div className="showreel-reduced-head">
            <span className="eyebrow">OFFER ZONE / MONTHLY PACKAGES</span>
            <h2>Monthly growth packages.</h2>
          </div>
          <div className="showreel-reduced-grid">
            {PRICING_PACKAGES.map((pkg) => {
              const bookable = packageToBookable(pkg);
              return (
                <article
                  key={pkg.id}
                  className="showreel-pkg-card"
                  onClick={() => openDetails(bookable)}
                >
                  <div className="showreel-pkg-media">
                    <Image
                      src={pkg.image}
                      alt={pkg.imageAlt}
                      fill
                      sizes="(max-width: 768px) 92vw, 480px"
                      className="showreel-pkg-img"
                      style={{ objectPosition: pkg.imagePosition || "center" }}
                      unoptimized={pkg.image.endsWith(".svg")}
                    />
                  </div>
                  <div className="showreel-pkg-body">
                    <div className="showreel-pkg-top">
                      <span className="pkg-num">{pkg.number}</span>
                      {pkg.badge && (
                        <span className="pkg-badge">{pkg.badge}</span>
                      )}
                    </div>
                    <h3>{pkg.name}</h3>
                    <div className="pkg-price">
                      <strong>{pkg.priceDisplay}</strong>
                      <span>{pkg.billingLabel}</span>
                    </div>
                    <ul className="pkg-deliverables">
                      {pkg.deliverables.map((item) => (
                        <li key={item}>
                          <Check size={15} strokeWidth={2.5} />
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
                        <Eye size={15} /> View Details
                      </button>
                      <button
                        type="button"
                        className="pkg-btn-book"
                        onClick={() => openBooking(bookable)}
                      >
                        Book Now
                        <span>
                          <ArrowUpRight size={15} />
                        </span>
                      </button>
                    </div>
                  </div>
                </article>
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

  return (
    <>
      <section
        ref={trackRef}
        id="pricing"
        className="showreel-track"
        aria-label="Agendado Offer Zone — Monthly Growth Packages"
      >
        <motion.div
          className="showreel-sticky"
          style={{ backgroundColor: bgColor }}
        >
          <div className="showreel-stage">
            <motion.span
              className="showreel-label showreel-label-left"
              style={{ x: leftX, opacity: labelOpacity, color: labelColor }}
            >
              Offer
            </motion.span>

            <motion.div
              ref={pillRef}
              className="showreel-pill"
              style={{
                width: pillWidth,
                height: pillHeight,
                borderRadius: pillRadius,
              }}
            >
              <motion.div
                ref={feedRef}
                className="showreel-feed"
                style={{ y: feedY }}
              >
                {PRICING_PACKAGES.map((pkg) => {
                  const bookable = packageToBookable(pkg);

                  return (
                    <article
                      key={pkg.id}
                      className={`showreel-pkg-card ${
                        pkg.badge ? "is-featured" : ""
                      }`}
                      onClick={() => openDetails(bookable)}
                    >
                      <div className="showreel-pkg-media">
                        <Image
                          src={pkg.image}
                          alt={pkg.imageAlt}
                          fill
                          sizes="(max-width: 768px) 92vw, 460px"
                          className="showreel-pkg-img"
                          style={{
                            objectPosition: pkg.imagePosition || "center",
                          }}
                          unoptimized={pkg.image.endsWith(".svg")}
                        />
                        <div className="showreel-pkg-media-badges">
                          <span className="pkg-num">{pkg.number} / 06</span>
                          {pkg.badge && (
                            <span className="pkg-badge">{pkg.badge}</span>
                          )}
                        </div>
                      </div>

                      <div className="showreel-pkg-body">
                        <div className="showreel-pkg-head">
                          <div>
                            <span className="eyebrow">MONTHLY PACKAGE</span>
                            <h3>{pkg.name}</h3>
                          </div>
                          <div className="pkg-price">
                            <strong>{pkg.priceDisplay}</strong>
                            <span>{pkg.billingLabel}</span>
                          </div>
                        </div>

                        <ul className="showreel-pkg-list">
                          {pkg.deliverables.map((item) => (
                            <li key={item}>
                              <Check size={15} strokeWidth={2.5} />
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
                  );
                })}
              </motion.div>
            </motion.div>

            <motion.span
              className="showreel-label showreel-label-right"
              style={{ x: rightX, opacity: labelOpacity, color: labelColor }}
            >
              Zone
            </motion.span>
          </div>

          <motion.p
            className="showreel-scroll-hint"
            style={{ opacity: hintOpacity }}
          >
            Scroll to explore 6 packages ↓
          </motion.p>
        </motion.div>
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
