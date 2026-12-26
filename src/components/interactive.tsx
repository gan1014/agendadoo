"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import {
  ArrowUpRight,
  ArrowDown,
  Menu,
  X,
  Plus,
  Minus,
} from "lucide-react";

import { motion, useReducedMotion } from "framer-motion";

import { navigation, services } from "@/lib/site";
import { ServiceArtwork } from "@/components/artwork";

export function Reveal({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const reduced = useReducedMotion();

  return (
    <motion.div
      className={className}
      initial={
        reduced
          ? false
          : {
              opacity: 0.01,
              y: 28,
              clipPath: "inset(0 0 18% 0)",
            }
      }
      whileInView={{
        opacity: 1,
        y: 0,
        clipPath: "inset(0 0 0% 0)",
      }}
      viewport={{ once: true, amount: 0.08 }}
      transition={{
        duration: 0.65,
        ease: [0.22, 1, 0.36, 1],
      }}
    >
      {children}
    </motion.div>
  );
}

export function Logo() {
  return (
    <Link href="/" className="logo" aria-label="AGENDADO home">
      <Image
        src="/logo.jpeg"
        alt="AGENDADO — Digital Growth & Automation Studio"
        width={34}
        height={34}
        className="logo-img"
        priority
      />
      <span>AGENDADO</span>
    </Link>
  );
}

export function Header() {
  const pathname = usePathname();
  const dialog = useRef<HTMLDialogElement>(null);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    dialog.current?.close();
  }, [pathname]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 16);

    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });

    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      className={scrolled ? "header is-scrolled" : "header"}
      id="site-header"
    >
      <Logo />

      <nav className="desktop-navigation" aria-label="Main navigation">
        {navigation.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            aria-current={
              pathname.startsWith(item.href) ? "page" : undefined
            }
          >
            <span className="nav-roll">
              <span>{item.label}</span>
              <span aria-hidden="true">{item.label}</span>
            </span>
          </Link>
        ))}
      </nav>

      <Link className="nav-contact" href="/contact">
        Let&apos;s talk
        <span>
          <ArrowUpRight size={18} />
        </span>
      </Link>

      <button
        className="menu-button"
        aria-label="Open navigation"
        aria-haspopup="dialog"
        onClick={() => dialog.current?.showModal()}
      >
        <Menu size={24} />
      </button>

      <dialog
        className="mobile-dialog"
        ref={dialog}
        aria-label="Mobile navigation"
      >
        <div className="mobile-dialog-top">
          <Logo />
          <button
            aria-label="Close navigation"
            onClick={() => dialog.current?.close()}
          >
            <X size={30} />
          </button>
        </div>

        <nav aria-label="Mobile menu">
          {[
            { label: "Home", href: "/" },
            ...navigation,
            { label: "Contact", href: "/contact" },
          ].map((item) => (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => dialog.current?.close()}
            >
              {item.label}
              <ArrowUpRight />
            </Link>
          ))}
        </nav>
      </dialog>
    </header>
  );
}

export function ProblemSelector() {
  const [selected, setSelected] = useState(0);
  const service = services[selected];

  return (
    <div className="problem-grid">
      <div className="problem-options">
        {services.map((item, index) => (
          <button
            key={item.id}
            className={index === selected ? "selected" : ""}
            onClick={() => setSelected(index)}
            aria-pressed={index === selected}
          >
            {item.problem}
            {selected === index ? <Minus /> : <Plus />}
          </button>
        ))}
      </div>

      <div className="problem-result" aria-live="polite">
        <ServiceArtwork index={selected} />

        <div>
          <span className="eyebrow">THE SOLUTION</span>
          <h3>{service.title}</h3>
          <p>{service.solution}</p>

          <Link
            className="text-link"
            href={`/services/${service.id}`}
          >
            Explore {service.short}
            <ArrowUpRight size={19} />
          </Link>
        </div>
      </div>
    </div>
  );
}

export function DemoShowcase() {
  const [selected, setSelected] = useState(0);

  return (
    <div className="demo-showcase">
      <div className="demo-controls">
        {services.map((service, index) => (
          <button
            key={service.id}
            onClick={() => setSelected(index)}
            aria-pressed={selected === index}
            className={selected === index ? "active" : ""}
          >
            {service.short}
          </button>
        ))}
      </div>

      <div className="demo-stage">
        <div className="demo-art">
          <ServiceArtwork index={selected} />
        </div>

        <div className="demo-info" aria-live="polite">
          <span className="eyebrow">STUDIO DEMONSTRATION</span>

          <h3>{services[selected].headline}</h3>
          <p>{services[selected].solution}</p>

          <Link
            href={`/services/${services[selected].id}`}
            className="button button-lime"
          >
            Explore service
            <ArrowUpRight />
          </Link>
        </div>
      </div>
    </div>
  );
}

export function ScrollControl() {
  return (
    <a className="scroll-control" href="#work">
      Explore our work
      <span>
        <ArrowDown size={19} />
      </span>
    </a>
  );
}
