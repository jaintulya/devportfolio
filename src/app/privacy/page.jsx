import Link from "next/link";

export const metadata = {
  title: "Privacy Policy — Shaadi Pitara",
  description:
    "How Shaadi Pitara handles visitor inquiries, WhatsApp/email communications, and embedded third-party services.",
  alternates: {
    canonical: "https://www.shaadipitara.in/privacy",
  },
};

export default function PrivacyPage() {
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
          Privacy <i>Policy</i>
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
            <h2 style={{ fontSize: 24, marginBottom: 10, color: "#FEF5E6" }}>1. Information We Collect</h2>
            <p>
              This website is a portfolio showcase for Shaadi Pitara and does not require account registration or
              collect personal data through on-site forms. When you choose to contact us via WhatsApp, phone, or email,
              we only receive the details you voluntarily share (such as your name, wedding dates, venue, and event
              preferences) to respond to your inquiry.
            </p>
          </section>

          <section>
            <h2 style={{ fontSize: 24, marginBottom: 10, color: "#FEF5E6" }}>2. Browser Storage &amp; Cookies</h2>
            <p>
              We use minimal browser <code>sessionStorage</code> strictly for UI experience (such as remembering
              in-session navigation targets and preloader state). We do not sell personal data or run third-party
              advertising trackers on this website.
            </p>
          </section>

          <section>
            <h2 style={{ fontSize: 24, marginBottom: 10, color: "#FEF5E6" }}>3. Third-Party Services &amp; Links</h2>
            <p>
              Our website embeds Google Maps on the Contacts section and streams selected media assets via Cloudinary.
              Outbound links connect to WhatsApp, Instagram, YouTube, Pinterest, Gmail, and Google Maps. Interactions
              with those external platforms are governed by their respective privacy policies.
            </p>
          </section>

          <section>
            <h2 style={{ fontSize: 24, marginBottom: 10, color: "#FEF5E6" }}>4. Wedding Media &amp; Client Privacy</h2>
            <p>
              Client wedding reels, stories, and photography are published on our portfolio or social channels only in
              accordance with client consent and agreed booking terms. If you appear in any featured media and wish to
              request removal or an update, please contact us directly and we will address your request promptly.
            </p>
          </section>

          <section>
            <h2 style={{ fontSize: 24, marginBottom: 10, color: "#FEF5E6" }}>5. Contact Us</h2>
            <p>
              For any privacy questions or data requests, reach out to Shaadi Pitara at{" "}
              <a href="mailto:shaadi.pitaraa@gmail.com" style={{ color: "#D4B896" }}>
                shaadi.pitaraa@gmail.com
              </a>{" "}
              or call{" "}
              <a href="tel:+919377150889" style={{ color: "#D4B896" }}>
                +91 93771 50889
              </a>
              . Studio address: 32, Angel Arcade, Sarvodaya Nagar, Opp. Kalupur Co-op. Bank, Ghatlodiya, Ahmedabad,
              Gujarat – 380061.
            </p>
          </section>
        </div>
      </div>
    </main>
  );
}
