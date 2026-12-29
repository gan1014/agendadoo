"use client";

import { useRef } from "react";
import { motion, useInView, useReducedMotion } from "framer-motion";

interface LetterPaths {
  id: string;
  paths: string[];
  delay: number;
}

/**
 * Geometric hollow-outline paths for FULL CAPS "AGENDADO"
 * ViewBox: 0 0 920 132 (cap height y=16..116)
 */
const AGENDADO_CAPS_LETTERS: LetterPaths[] = [
  {
    id: "A-1",
    delay: 0,
    paths: [
      // Outer A
      "M 20 116 L 56 16 L 78 16 L 114 116 L 94 116 L 86 92 L 48 92 L 40 116 Z",
      // Inner triangle counter
      "M 53 76 L 81 76 L 67 36 Z",
    ],
  },
  {
    id: "G",
    delay: 0.14,
    paths: [
      "M 222 62 L 174 62 L 174 78 L 204 78 C 201 93 190 101 174 101 C 155 101 143 87 143 66 C 143 45 155 31 174 31 C 187 31 196 37 201 46 L 219 37 C 211 23 195 14 174 14 C 143 14 123 36 123 66 C 123 96 143 118 174 118 C 204 118 222 98 222 68 Z",
    ],
  },
  {
    id: "E",
    delay: 0.28,
    paths: [
      "M 242 16 L 316 16 L 316 33 L 261 33 L 261 57 L 310 57 L 310 74 L 261 74 L 261 99 L 318 99 L 318 116 L 242 116 Z",
    ],
  },
  {
    id: "N",
    delay: 0.42,
    paths: [
      "M 338 116 L 338 16 L 357 16 L 403 84 L 403 16 L 422 16 L 422 116 L 403 116 L 357 48 L 357 116 Z",
    ],
  },
  {
    id: "D-1",
    delay: 0.56,
    paths: [
      // Outer D
      "M 446 16 L 484 16 C 516 16 536 35 536 66 C 536 97 516 116 484 116 L 446 116 Z",
      // Inner D counter
      "M 465 33 L 465 99 L 483 99 C 504 99 516 86 516 66 C 516 46 504 33 483 33 Z",
    ],
  },
  {
    id: "A-2",
    delay: 0.7,
    paths: [
      "M 546 116 L 582 16 L 604 16 L 640 116 L 620 116 L 612 92 L 574 92 L 566 116 Z",
      "M 579 76 L 607 76 L 593 36 Z",
    ],
  },
  {
    id: "D-2",
    delay: 0.84,
    paths: [
      "M 654 16 L 692 16 C 724 16 744 35 744 66 C 744 97 724 116 692 116 L 654 116 Z",
      "M 673 33 L 673 99 L 691 99 C 712 99 724 86 724 66 C 724 46 712 33 691 33 Z",
    ],
  },
  {
    id: "O",
    delay: 0.98,
    paths: [
      // Outer O
      "M 812 14 C 780 14 758 36 758 66 C 758 96 780 118 812 118 C 844 118 866 96 866 66 C 866 36 844 14 812 14 Z",
      // Inner O counter
      "M 812 32 C 833 32 846 46 846 66 C 846 86 833 100 812 100 C 791 100 778 86 778 66 C 778 46 791 32 812 32 Z",
    ],
  },
];

export function FooterFuseWordmark() {
  const containerRef = useRef<HTMLDivElement>(null);
  const inView = useInView(containerRef, { once: true, amount: 0.3 });
  const reducedMotion = useReducedMotion();

  return (
    <div
      ref={containerRef}
      className="footer-wordmark-wrap"
      aria-label="AGENDADO"
    >
      <svg
        viewBox="0 0 886 132"
        className="footer-wordmark-svg"
        fill="none"
        role="img"
        aria-label="AGENDADO"
      >
        <defs>
          <filter
            id="agendado-spark-glow"
            x="-20%"
            y="-20%"
            width="140%"
            height="140%"
          >
            <feGaussianBlur stdDeviation="2.6" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>

          <linearGradient id="agendado-white-sweep" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#fbfeeb" />
            <stop offset="100%" stopColor="#fbfeeb" />
          </linearGradient>

          <mask id="agendado-sweep-mask">
            <motion.rect
              x="0"
              y="0"
              height="132"
              fill="white"
              initial={{ width: 0 }}
              animate={
                reducedMotion
                  ? { width: 886 }
                  : inView
                    ? { width: 886 }
                    : { width: 0 }
              }
              transition={{
                duration: reducedMotion ? 0 : 0.85,
                delay: reducedMotion ? 0 : 2.05,
                ease: [0.22, 1, 0.36, 1],
              }}
            />
          </mask>
        </defs>

        {/* Layer 1: Subtle dotted unlit fuse guide */}
        <g>
          {AGENDADO_CAPS_LETTERS.map((letter) =>
            letter.paths.map((d, idx) => (
              <path
                key={`guide-${letter.id}-${idx}`}
                d={d}
                stroke="#dcfe50"
                strokeOpacity={0.22}
                strokeWidth={1.75}
                strokeDasharray="2.5 5.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            ))
          )}
        </g>

        {/* Layer 2: Burning fuse trace in #dcfe50 */}
        {!reducedMotion && (
          <g>
            {AGENDADO_CAPS_LETTERS.map((letter) =>
              letter.paths.map((d, idx) => (
                <motion.path
                  key={`trace-${letter.id}-${idx}`}
                  d={d}
                  pathLength={1}
                  stroke="#dcfe50"
                  strokeWidth={2.2}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  initial={{ pathLength: 0, opacity: 0 }}
                  animate={
                    inView
                      ? { pathLength: 1, opacity: 1 }
                      : { pathLength: 0, opacity: 0 }
                  }
                  transition={{
                    pathLength: {
                      duration: 0.95,
                      delay: letter.delay + idx * 0.12,
                      ease: [0.4, 0, 0.2, 1],
                    },
                    opacity: {
                      duration: 0.12,
                      delay: letter.delay + idx * 0.12,
                    },
                  }}
                />
              ))
            )}
          </g>
        )}

        {/* Layer 3: Bright #fbfeeb spark tips racing along the paths */}
        {!reducedMotion && (
          <g filter="url(#agendado-spark-glow)">
            {AGENDADO_CAPS_LETTERS.map((letter) =>
              letter.paths.map((d, idx) => (
                <motion.path
                  key={`spark-${letter.id}-${idx}`}
                  d={d}
                  pathLength={1}
                  stroke="#fbfeeb"
                  strokeWidth={3}
                  strokeLinecap="round"
                  strokeDasharray="0.055 1.1"
                  initial={{ strokeDashoffset: 0.06, opacity: 0 }}
                  animate={
                    inView
                      ? {
                          strokeDashoffset: -1.02,
                          opacity: [0, 1, 1, 0],
                        }
                      : { strokeDashoffset: 0.06, opacity: 0 }
                  }
                  transition={{
                    strokeDashoffset: {
                      duration: 0.95,
                      delay: letter.delay + idx * 0.12,
                      ease: [0.4, 0, 0.2, 1],
                    },
                    opacity: {
                      duration: 0.95,
                      delay: letter.delay + idx * 0.12,
                      times: [0, 0.08, 0.88, 1],
                    },
                  }}
                />
              ))
            )}
          </g>
        )}

        {/* Layer 4: Left-to-right bright #fbfeeb illumination sweep */}
        <g mask="url(#agendado-sweep-mask)">
          {AGENDADO_CAPS_LETTERS.map((letter) =>
            letter.paths.map((d, idx) => (
              <path
                key={`lit-${letter.id}-${idx}`}
                d={d}
                stroke="url(#agendado-white-sweep)"
                strokeWidth={2.35}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            ))
          )}
        </g>
      </svg>
    </div>
  );
}
