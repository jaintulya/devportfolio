import Link from "next/link";

export const metadata = {
  title: "Terms & Booking Information — Shaadi Pitara",
  description:
    "General website terms, intellectual property notice, and wedding content booking overview for Shaadi Pitara.",
  alternates: {
    canonical: "https://www.shaadipitara.in/terms",
  },
};

export default function TermsPage() {
  return (
    <main
      id="main-content"
      style={{
        minHeight: "100svh",
        backgroundColor: "#3A0B0E",
        backgroundImage: "url(/seamless-texture.webp)",
        backgroundRepeat: "repeat",
        backgroundSize: "600px 600px",
        color: "#F6E5CB",
        padding: "clamp(64px, 8vw, 110px) clamp(18px, 5vw, 48px) 80px",
      }}
    >
      <div style={{ maxWidth: 780, margin: "0 auto" }}>
        <Link
          href="/"
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 8,
            fontFamily: "var(--font-mono)",
            fontSize: 10,
            letterSpacing: "0.2em",
            textTransform: "uppercase",
            color: "#D4B896",
            textDecoration: "none",
            marginBottom: 32,
          }}
        >
          &larr; Back to Home
        </Link>

        <h1 className="c-heading" style={{ margin: "0 0 14px" }}>
          Terms &amp; <i>Booking Info</i>
        </h1>
        <p
          style={{
            fontFamily: "var(--font-mono)",
            fontSize: 11,
            letterSpacing: "0.14em",
            textTransform: "uppercase",
            color: "rgba(212, 184, 150, 0.65)",
            marginBottom: 40,
          }}
        >
          Shaadi Pitara · Ahmedabad, Gujarat, India
        </p>

        <div
          style={{
            display: "grid",
            gap: 28,
            fontFamily: "var(--font-body)",
            fontSize: 15,
            lineHeight: 1.8,
            color: "rgba(246, 229, 203, 0.85)",
          }}
        >
          <section>
            <h2 style={{ fontSize: 24, marginBottom: 10, color: "#FEF5E6" }}>1. Portfolio &amp; Pricing Guide</h2>
            <p>
              Package tiers, deliverables, and pricing shown on our{" "}
              <Link href="/packages" style={{ color: "#D4B896" }}>
                Packages
              </Link>{" "}
              page serve as a transparent guide. Final event scope, schedules, custom add-ons (such as drone coverage),
              and destination travel/accommodation logistics are confirmed directly in writing prior to booking.
            </p>
          </section>

          <section>
            <h2 style={{ fontSize: 24, marginBottom: 10, color: "#FEF5E6" }}>2. Delivery Timelines</h2>
            <p>
              Initial teaser and highlight reels are typically shared within 24–48 hours of key celebrations, with
              complete raw and edited deliverables handed over within 15–20 working days after the wedding concludes,
              unless a custom schedule is agreed in writing.
            </p>
          </section>

          <section>
            <h2 style={{ fontSize: 24, marginBottom: 10, color: "#FEF5E6" }}>3. Intellectual Property</h2>
            <p>
              All reels, photographs, branding, logos, and original content displayed on{" "}
              <code>www.shaadipitara.in</code> are the property of Shaadi Pitara or featured with permission. Content
              may not be downloaded, redistributed, or used commercially without prior written consent.
            </p>
          </section>

          <section>
            <h2 style={{ fontSize: 24, marginBottom: 10, color: "#FEF5E6" }}>4. Contact</h2>
            <p>
              Questions regarding bookings or these terms can be directed to{" "}
              <a href="mailto:shaadi.pitaraa@gmail.com" style={{ color: "#D4B896" }}>
                shaadi.pitaraa@gmail.com
              </a>{" "}
              or{" "}
              <a href="tel:+919377150889" style={{ color: "#D4B896" }}>
                +91 93771 50889
              </a>
              .
            </p>
          </section>
        </div>
      </div>
    </main>
  );
}
