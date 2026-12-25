"use client";

export default function ErrorPage({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main>
      <section className="inner-hero">
        <span className="eyebrow">SOMETHING WENT WRONG</span>

        <h1>Let&apos;s try again.</h1>

        <p>This page could not be loaded.</p>

        <div className="actions">
          <button
            type="button"
            className="button button-lime"
            onClick={reset}
          >
            Try again ↗
          </button>
        </div>
      </section>
    </main>
  );
}
