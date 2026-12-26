"use client";

import { useEffect, useRef, useState } from "react";
import { Check, ChevronsRight, LoaderCircle } from "lucide-react";

interface SwipeSliderProps {
  label: string;
  completedLabel?: string;
  loadingLabel?: string;
  disabled?: boolean;
  loading?: boolean;
  completed?: boolean;
  onComplete: () => void;
  ariaLabel?: string;
}

export function SwipeSlider({
  label,
  completedLabel = "Confirmed",
  loadingLabel = "Processing…",
  disabled = false,
  loading = false,
  completed = false,
  onComplete,
  ariaLabel,
}: SwipeSliderProps) {
  const trackRef = useRef<HTMLDivElement>(null);
  const thumbRef = useRef<HTMLDivElement>(null);

  const [dragging, setDragging] = useState(false);
  const [dragX, setDragX] = useState(0);
  const [maxTravel, setMaxTravel] = useState(220);
  const [localDone, setLocalDone] = useState(false);

  const startXRef = useRef(0);
  const pointerIdRef = useRef<number | null>(null);
  const hasMovedRef = useRef(false);

  const isDone = completed || localDone;
  const isLocked = disabled || loading || isDone;

  useEffect(() => {
    if (!completed) {
      setLocalDone(false);
      setDragX(0);
    }
  }, [completed]);

  useEffect(() => {
    const measure = () => {
      if (!trackRef.current || !thumbRef.current) return;
      const trackW = trackRef.current.clientWidth;
      const thumbW = thumbRef.current.clientWidth;
      const padding = 10; // 5px left + 5px right
      setMaxTravel(Math.max(80, trackW - thumbW - padding));
    };

    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, []);

  const progress = isDone
    ? 1
    : maxTravel > 0
      ? Math.min(1, Math.max(0, dragX / maxTravel))
      : 0;

  const nearThreshold = progress >= 0.82;

  function triggerComplete() {
    setLocalDone(true);
    setDragX(maxTravel);
    setDragging(false);
    onComplete();
  }

  function handlePointerDown(e: React.PointerEvent<HTMLDivElement>) {
    if (isLocked) return;
    if (e.button !== 0 && e.pointerType === "mouse") return;

    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore if pointer capture is unavailable
    }
    pointerIdRef.current = e.pointerId;
    startXRef.current = e.clientX - dragX;
    hasMovedRef.current = false;
    setDragging(true);
  }

  function handlePointerMove(e: React.PointerEvent<HTMLDivElement>) {
    if (!dragging || pointerIdRef.current !== e.pointerId || isLocked) return;

    const delta = e.clientX - startXRef.current;
    if (Math.abs(delta) > 4) {
      hasMovedRef.current = true;
    }

    const clamped = Math.min(maxTravel, Math.max(0, delta));
    setDragX(clamped);
  }

  function handlePointerUpOrCancel(e: React.PointerEvent<HTMLDivElement>) {
    if (!dragging || pointerIdRef.current !== e.pointerId) return;

    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // ignore if already released
    }
    pointerIdRef.current = null;
    setDragging(false);

    if (isLocked) return;

    const currentRatio = maxTravel > 0 ? dragX / maxTravel : 0;
    if (hasMovedRef.current && currentRatio >= 0.82) {
      triggerComplete();
    } else {
      setDragX(0);
    }
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLDivElement>) {
    if (isLocked) return;

    if (e.key === "ArrowRight") {
      e.preventDefault();
      const next = Math.min(maxTravel, dragX + maxTravel * 0.28);
      setDragX(next);
      if (next / maxTravel >= 0.82) {
        triggerComplete();
      }
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      setDragX(Math.max(0, dragX - maxTravel * 0.28));
    } else if (e.key === "End") {
      e.preventDefault();
      triggerComplete();
    }
  }

  const displayLabel = loading
    ? loadingLabel
    : isDone
      ? completedLabel
      : label;

  const currentX = isDone ? maxTravel : dragX;

  return (
    <div
      ref={trackRef}
      role="slider"
      tabIndex={isLocked ? -1 : 0}
      aria-label={ariaLabel || label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(progress * 100)}
      aria-disabled={disabled || loading}
      onKeyDown={handleKeyDown}
      className={[
        "swipe-track",
        dragging ? "is-dragging" : "",
        nearThreshold && dragging ? "is-ready" : "",
        isDone ? "is-complete" : "",
        disabled ? "is-disabled" : "",
        loading ? "is-loading" : "",
      ]
        .filter(Boolean)
        .join(" ")}
    >
      <div
        className="swipe-fill"
        style={{
          width: isDone
            ? "100%"
            : `calc(${Math.round(currentX)}px + 54px)`,
          transition: dragging ? "none" : "width 280ms cubic-bezier(0.22, 1, 0.36, 1)",
        }}
        aria-hidden="true"
      />

      <span
        className="swipe-label"
        style={{
          opacity: isDone || loading ? 1 : Math.max(0.12, 1 - progress * 1.35),
        }}
      >
        {displayLabel}
      </span>

      <div
        ref={thumbRef}
        className="swipe-thumb"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUpOrCancel}
        onPointerCancel={handlePointerUpOrCancel}
        style={{
          transform: `translate3d(${currentX}px, 0, 0) scale(${
            dragging && nearThreshold ? 1.06 : dragging ? 1.02 : 1
          })`,
          transition: dragging
            ? "transform 60ms linear"
            : "transform 300ms cubic-bezier(0.22, 1, 0.36, 1)",
        }}
      >
        {loading ? (
          <LoaderCircle size={20} className="animate-spin" />
        ) : isDone ? (
          <Check size={20} strokeWidth={2.75} />
        ) : (
          <ChevronsRight size={20} strokeWidth={2.5} />
        )}
      </div>
    </div>
  );
}
