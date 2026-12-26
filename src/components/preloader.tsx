"use client";

import Image from "next/image";
import { useEffect, useState } from "react";

export function Preloader() {
  const [phase, setPhase] = useState<"hold" | "wipe" | "done">("hold");

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
      setPhase("done");
      return;
    }

    const wipeTimer = window.setTimeout(() => {
      setPhase("wipe");
    }, 450);

    const doneTimer = window.setTimeout(() => {
      setPhase("done");
    }, 1150);

    return () => {
      window.clearTimeout(wipeTimer);
      window.clearTimeout(doneTimer);
    };
  }, []);

  if (phase === "done") return null;

  return (
    <div
      className={`preloader ${phase === "wipe" ? "is-wiping" : ""}`}
      aria-hidden="true"
    >
      <div className="preloader-columns">
        <div className="preloader-col" />
        <div className="preloader-col" />
        <div className="preloader-col" />
        <div className="preloader-col" />
      </div>

      <div className="preloader-brand">
        <div className="preloader-logo">
          <Image
            src="/logo.jpeg"
            alt="AGENDADO — Digital Growth & Automation Studio"
            width={46}
            height={46}
            className="preloader-logo-img"
            priority
          />
          <span>AGENDADO</span>
        </div>

        <p>AUTOMATION &amp; DIGITAL GROWTH THAT WORKS.</p>
      </div>
    </div>
  );
}
