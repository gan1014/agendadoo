"use client";

import { Fragment, useEffect, useRef } from "react";
import { useReducedMotion, useScroll, useMotionValueEvent } from "framer-motion";

type Tone = "dark" | "light";

export function ScrollText({
  lines,
  as = "h2",
  tone = "dark",
  className = "",
}: {
  lines: string[];
  as?: "h1" | "h2" | "h3" | "p";
  tone?: Tone;
  className?: string;
}) {
  const containerRef = useRef<HTMLHeadingElement & HTMLParagraphElement>(null);
  const charRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const reduced = useReducedMotion();

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start 0.88", "end 0.44"],
  });

  const mutedColor =
    tone === "dark" ? "rgb(26 26 26 / 18%)" : "rgb(251 254 235 / 20%)";
  const activeColor = "#dcfe50";
  const finalColor = tone === "dark" ? "#1a1a1a" : "#fbfeeb";

  function paintChars(progress: number) {
    const chars = charRefs.current;
    const total = chars.length;
    if (!total) return;

    const wavePos = progress * (total + 5);

    for (let i = 0; i < total; i++) {
      const span = chars[i];
      if (!span) continue;

      const dist = wavePos - i;
      if (dist <= 0) {
        span.style.color = mutedColor;
      } else if (dist < 4) {
        span.style.color = activeColor;
      } else {
        span.style.color = finalColor;
      }
    }
  }

  useEffect(() => {
    if (reduced) {
      paintChars(1);
      return;
    }
    paintChars(scrollYProgress.get());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reduced]);

  useMotionValueEvent(scrollYProgress, "change", (latest) => {
    if (reduced) return;
    paintChars(latest);
  });

  const Tag = as;
  const fullText = lines.join(" ");
  let charIndex = 0;

  return (
    <Tag
      ref={containerRef}
      className={`scroll-text ${className}`.trim()}
      aria-label={fullText}
    >
      <span aria-hidden="true">
        {lines.map((line, lineIdx) => (
          <Fragment key={lineIdx}>
            {lineIdx > 0 && <br />}
            {line.split(" ").map((word, wordIdx, words) => (
              <Fragment key={`${lineIdx}-${wordIdx}`}>
                <span className="scroll-word">
                  {Array.from(word).map((char) => {
                    const idx = charIndex++;
                    return (
                      <span
                        key={idx}
                        ref={(el) => {
                          charRefs.current[idx] = el;
                        }}
                        className="scroll-char"
                        style={{ color: reduced ? finalColor : mutedColor }}
                      >
                        {char}
                      </span>
                    );
                  })}
                </span>
                {wordIdx < words.length - 1 ? " " : ""}
              </Fragment>
            ))}
          </Fragment>
        ))}
      </span>
    </Tag>
  );
}
