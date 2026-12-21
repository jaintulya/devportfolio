"use client";

import { useEffect } from "react";
import Link from "next/link";

const WHATSAPP_URL = `https://wa.me/919377150889?text=${encodeURIComponent(
  "Hi Shaadi Pitara, I would like to enquire about your wedding services."
)}`;

export default function Error({ error, reset }) {
  useEffect(() => {
    console.error("Shaadi Pitara route error:", error);
  }, [error]);

  return (
    <main
      style={{
        minHeight: "100svh",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: "#3A0B0E",
        backgroundImage: "url(/seamless-texture.webp)",
        backgroundRepeat: "repeat",
        backgroundSize: "600px 600px",
        color: "#F6E5CB",
        padding: "32px 24px",
        textAlign: "center",
      }}
    >
      <div style={{ maxWidth: 520 }}>
        <p
          style={{
            fontFamily: "var(--font-mono, monospace)",
            fontSize: 11,
            letterSpacing: "0.26em",
            textTransform: "uppercase",
            color: "#D4B896",
            marginBottom: 16,
          }}
        >
          Something Went Wrong
        </p>
        <h1
          style={{
            fontFamily: "var(--font-display, Georgia, serif)",
            fontSize: "clamp(34px, 5.5vw, 56px)",
            fontWeight: 500,
            lineHeight: 1.1,
            margin: "0 0 18px",
            color: "#F6E5CB",
          }}
        >
          A momentary <i style={{ color: "#D4B896" }}>pause.</i>
        </h1>
        <p
          style={{
            fontFamily: "var(--font-body, sans-serif)",
            fontSize: 15,
            lineHeight: 1.75,
            color: "rgba(246, 229, 203, 0.72)",
            marginBottom: 32,
          }}
        >
          We hit an unexpected glitch loading this page. Try refreshing below, or reach out to us directly on WhatsApp.
        </p>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 12, justifyContent: "center" }}>
          <button
            type="button"
            onClick={() => reset()}
            style={{
              padding: "13px 28px",
              borderRadius: 999,
              border: "none",
              background: "#F6E5CB",
              color: "#2E0A0D",
              fontFamily: "var(--font-mono, monospace)",
              fontSize: 11,
              fontWeight: 600,
              letterSpacing: "0.18em",
              textTransform: "uppercase",
              cursor: "pointer",
            }}
          >
            Try Again
          </button>
          <Link
            href="/"
            style={{
              padding: "13px 28px",
              borderRadius: 999,
              border: "1px solid rgba(212, 184, 150, 0.45)",
              color: "#F6E5CB",
              fontFamily: "var(--font-mono, monospace)",
              fontSize: 11,
              letterSpacing: "0.18em",
              textTransform: "uppercase",
              textDecoration: "none",
            }}
          >
            Return Home
          </Link>
          <a
            href={WHATSAPP_URL}
            target="_blank"
            rel="noopener noreferrer"
            style={{
              padding: "13px 28px",
              borderRadius: 999,
              border: "1px solid rgba(212, 184, 150, 0.3)",
              color: "#D4B896",
              fontFamily: "var(--font-mono, monospace)",
              fontSize: 11,
              letterSpacing: "0.18em",
              textTransform: "uppercase",
              textDecoration: "none",
            }}
          >
            WhatsApp Us
          </a>
        </div>
      </div>
    </main>
  );
}
