import { CTA } from "@/components/sections";

export default function NotFound() {
  return (
    <main>
      <section className="inner-hero">
        <span className="eyebrow">404 / PAGE NOT FOUND</span>

        <h1>Wrong turn.</h1>

        <p>The page you are looking for is not available.</p>

        <div className="actions">
          <CTA href="/" label="Return home" />
        </div>
      </section>
    </main>
  );
}
