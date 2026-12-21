"use client";

export default function GlobalError({ error, reset }) {
  return (
    <html lang="en-IN">
      <body
        style={{
          margin: 0,
          minHeight: "100svh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: "#2E0A0D",
          color: "#F6E5CB",
          fontFamily: "Georgia, serif",
          padding: 24,
          textAlign: "center",
        }}
      >
        <div style={{ maxWidth: 480 }}>
          <h1 style={{ fontSize: 36, fontWeight: 500, marginBottom: 14 }}>
            Shaadi Pitara
          </h1>
          <p style={{ fontFamily: "system-ui, sans-serif", fontSize: 15, opacity: 0.8, lineHeight: 1.7, marginBottom: 28 }}>
            Something unexpected occurred while loading the application. Please try reloading.
          </p>
          <button
            type="button"
            onClick={() => reset()}
            style={{
              padding: "12px 28px",
              borderRadius: 999,
              border: "none",
              background: "#F6E5CB",
              color: "#2E0A0D",
              fontFamily: "system-ui, sans-serif",
              fontSize: 12,
              fontWeight: 600,
              letterSpacing: "0.14em",
              textTransform: "uppercase",
              cursor: "pointer",
            }}
          >
            Reload Page
          </button>
        </div>
      </body>
    </html>
  );
}
