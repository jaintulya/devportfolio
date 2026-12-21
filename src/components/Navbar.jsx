"use client";
import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { useRouter, usePathname } from "next/navigation";

const WHATSAPP_URL = `https://wa.me/919377150889?text=${encodeURIComponent("Hi Shaadi Pitara, I would like to enquire about your wedding services. Please share more details. Thank you!")}`;

export default function Navbar() {
  const router = useRouter();
  const pathname = usePathname();
  const navRef = useRef(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [activeSection, setActiveSection] = useState("hero");
  const linkRefs = useRef({});
  const [menuReady, setMenuReady] = useState(false);
  const navigatingUntilRef = useRef(0);

  const isStandalone = pathname === "/packages" || pathname?.startsWith("/packages") || pathname === "/works";

  useEffect(() => {
    if (typeof window !== "undefined" && window.location.pathname !== "/" && !isStandalone) {
      navigatingUntilRef.current = Date.now() + 1600;
      const sectionMap = {
        "/work": "reels",
        "/services": "services",
        "/story": "story",
        "/contacts": "contact",
      };
      const initialId = sectionMap[window.location.pathname];
      if (initialId) {
        setActiveSection(initialId);
      }
    }
  }, [isStandalone]);
  const [scrolled, setScrolled] = useState(isStandalone);
  const thresholdRef = useRef(730);

  useEffect(() => {
    if (isStandalone) {
      setScrolled(true);
      return;
    }
    const measureThreshold = () => {
      // Cache threshold outside scroll loop to avoid synchronous getBoundingClientRect reflow per scroll tick
      const reelsEl = document.getElementById("reels");
      const heroEl = document.getElementById("hero");
      const spacerEl = document.getElementById("hero-scroll-spacer");
      const reelsDocTop = reelsEl ? reelsEl.getBoundingClientRect().top + window.scrollY : 0;
      const rawThreshold = reelsDocTop > 100
        ? reelsDocTop - 24
        : (spacerEl && spacerEl.offsetHeight > 100
            ? spacerEl.offsetHeight - 24
            : (heroEl && heroEl.offsetHeight > 100
                ? heroEl.offsetHeight - 24
                : (typeof window !== "undefined" ? window.innerHeight - 70 : 730)));
      thresholdRef.current = Math.max(240, rawThreshold);
    };
    const onScroll = () => {
      const next = window.scrollY >= thresholdRef.current;
      setScrolled((prev) => (prev === next ? prev : next));
    };
    const onResize = () => {
      measureThreshold();
      onScroll();
    };
    measureThreshold();
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize, { passive: true });
    window.addEventListener("sp:preloader-done", onResize);
    const timer = setTimeout(onResize, 350);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("sp:preloader-done", onResize);
      clearTimeout(timer);
    };
  }, [isStandalone]);

  // Robust scroll-spy: probe which section straddles the 35% viewport mark
  // Works correctly in BOTH scroll directions (top→bottom and bottom→top)
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (isStandalone) {
      setActiveSection("packages");
      return;
    }

    // Ordered list of sections with their URL path
    // Sections listed in page order (top → bottom)
    const SECTIONS = [
      { id: "hero", path: "/" },
      { id: "reels", path: "/work" },
      { id: "services", path: "/services" },
      { id: "story", path: "/story" },
      { id: "testimonials", path: "/story" },   // stays on /story
      { id: "faq", path: "/story" },   // stays on /story
      { id: "contact", path: "/contacts" },
    ];

    let rafId;
    let lastPath = typeof window !== "undefined" ? window.location.pathname : "/";
    let urlUpdateTimer = null;
    let sectionBounds = [];

    const measureSectionBounds = () => {
      const sy = window.scrollY || window.pageYOffset;
      sectionBounds = SECTIONS.map(({ id, path }) => {
        const el = document.getElementById(id);
        if (!el) return null;
        const rect = el.getBoundingClientRect();
        return { id, path, top: rect.top + sy, bottom: rect.bottom + sy };
      }).filter(Boolean);
    };

    const probe = () => {
      if (typeof window !== "undefined" && window.location.pathname.startsWith("/packages")) return;
      if (Date.now() < navigatingUntilRef.current) return;
      const scrollY = window.scrollY || window.pageYOffset;
      const vh = window.innerHeight;
      const fullH = document.documentElement.scrollHeight;

      // At very top → hero
      if (scrollY < vh * 0.45) {
        setActiveSection("hero");
        if (lastPath !== "/") {
          lastPath = "/";
          clearTimeout(urlUpdateTimer);
          urlUpdateTimer = setTimeout(() => {
            if (typeof window !== "undefined" && window.location.pathname !== "/") {
              window.history.replaceState(null, "", "/");
            }
          }, 700);
        }
        return;
      }

      // At very bottom → contact
      if (scrollY + vh >= fullH - 60) {
        setActiveSection("contact");
        if (lastPath !== "/contacts") {
          lastPath = "/contacts";
          clearTimeout(urlUpdateTimer);
          urlUpdateTimer = setTimeout(() => {
            if (typeof window !== "undefined" && window.location.pathname !== "/contacts") {
              window.history.replaceState(null, "", "/contacts");
            }
          }, 700);
        }
        return;
      }

      // Probe document Y using cached bounds (zero getBoundingClientRect reflow during scroll)
      if (!sectionBounds.length) measureSectionBounds();
      const docProbeY = scrollY + Math.min(vh * 0.35, 260);

      let matched = null;
      for (let i = sectionBounds.length - 1; i >= 0; i--) {
        const s = sectionBounds[i];
        if (s.top <= docProbeY && s.bottom > docProbeY) {
          matched = s;
          break;
        }
      }

      if (!matched) {
        for (let i = sectionBounds.length - 1; i >= 0; i--) {
          const s = sectionBounds[i];
          if (s.top <= docProbeY) {
            matched = s;
            break;
          }
        }
      }

      if (matched) {
        setActiveSection(matched.id);
        if (lastPath !== matched.path) {
          lastPath = matched.path;
          clearTimeout(urlUpdateTimer);
          urlUpdateTimer = setTimeout(() => {
            if (typeof window !== "undefined" && window.location.pathname !== matched.path) {
              window.history.replaceState(null, "", matched.path);
            }
          }, 700);
        }
      }
    };

    let lastProbe = 0;
    let throttleTimer = null;

    const throttledProbe = () => {
      const now = performance.now();
      if (now - lastProbe < 140) {
        clearTimeout(throttleTimer);
        throttleTimer = setTimeout(probe, 140);
        return;
      }
      lastProbe = now;
      probe();
    };

    const onScroll = () => {
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(throttledProbe);
    };

    const onResize = () => {
      measureSectionBounds();
      probe();
    };

    measureSectionBounds();
    const boundsTimer = setTimeout(measureSectionBounds, 500);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize, { passive: true });
    window.addEventListener("sp:preloader-done", onResize);
    probe(); // run once on mount

    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("sp:preloader-done", onResize);
      clearTimeout(boundsTimer);
      clearTimeout(throttleTimer);
      clearTimeout(urlUpdateTimer);
      cancelAnimationFrame(rafId);
    };
  }, []);

  // Mobile menu open/close
  useEffect(() => {
    if (mobileOpen) {
      requestAnimationFrame(() => {
        requestAnimationFrame(() => setMenuReady(true));
      });
    } else {
      setMenuReady(false);
    }
  }, [mobileOpen]);

  // Lock body scroll when mobile menu is open
  useEffect(() => {
    document.body.style.overflow = mobileOpen ? "hidden" : "";
    return () => { document.body.style.overflow = ""; };
  }, [mobileOpen]);

  // Escape to close mobile menu
  useEffect(() => {
    if (!mobileOpen) return;
    const onKey = (e) => { if (e.key === "Escape") setMobileOpen(false); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [mobileOpen]);

  // Map clean path → section element id
  const pathToId = {
    "/": "hero",
    "/work": "reels",
    "/services": "services",
    "/story": "story",
    "/contacts": "contact",
  };

  const go = (path) => {
    setMobileOpen(false);

    // If clicking Packages while on Packages, scroll to top
    if (path === "/packages" && (pathname === "/packages" || pathname?.startsWith("/packages"))) {
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }

    // Standalone pages navigate directly
    if (path === "/packages" || path === "/works") {
      router.push(path);
      return;
    }

    const id = pathToId[path] ?? "hero";
    const el = document.getElementById(id);

    // If the section exists on the CURRENT page (e.g. we are on homepage / section page)
    if (el) {
      window.history.pushState(null, "", path);
      setActiveSection(id);
      navigatingUntilRef.current = Date.now() + 1500;

      if (id === "hero") {
        if (window.__lenis) {
          window.__lenis.scrollTo(0, { duration: 1.2 });
        } else {
          window.scrollTo({ top: 0, behavior: "smooth" });
        }
      } else {
        if (window.__lenis) {
          window.__lenis.scrollTo(el, { offset: id === "reels" ? 0 : -20, duration: 1.2 });
        } else if (id === "reels") {
          const top = el.getBoundingClientRect().top + window.scrollY;
          window.scrollTo({ top, behavior: "smooth" });
        } else {
          el.scrollIntoView({ behavior: "smooth" });
        }
      }
    } else {
      // We are on a different page (e.g. /packages or /works) where section elements don't exist in DOM!
      // Set the intended target section in sessionStorage so HomeClient scrolls directly to it upon mount
      if (typeof window !== "undefined") {
        sessionStorage.setItem("sp_nav_target", id);
      }
      navigatingUntilRef.current = Date.now() + 1800;
      router.push(path);
    }
  };

  const links = [
    { l: "Work", path: "/work", sectionId: "reels" },
    { l: "Services", path: "/services", sectionId: "services" },
    { l: "Packages", path: "/packages", sectionId: "packages" },
    { l: "Our Story", path: "/story", sectionId: "story" },
    { l: "Contacts", path: "/contacts", sectionId: "contact" },
  ];

  const isHero = !isStandalone && !scrolled;

  return (
    <>
      <style dangerouslySetInnerHTML={{
        __html: `
        .main-navbar {
          position: fixed;
          top: 16px;
          left: 50%;
          transform: translateX(-50%);
          z-index: 200;
          width: auto;
          max-width: calc(100vw - 32px);
          border-radius: 100px;
          background: rgba(26, 5, 7, 0.84);
          backdrop-filter: blur(18px) saturate(1.25);
          -webkit-backdrop-filter: blur(18px) saturate(1.25);
          border: 1px solid rgba(212, 184, 150, 0.22);
          box-shadow: 0 12px 36px rgba(0, 0, 0, 0.45);
          padding-left: env(safe-area-inset-left);
          padding-right: env(safe-area-inset-right);
          will-change: transform, opacity;
          transition: opacity 0.35s cubic-bezier(0.23, 1, 0.32, 1), transform 0.35s cubic-bezier(0.23, 1, 0.32, 1);
        }

        /* On Web (Desktop > 1024px): Do not show navbar in Hero section; appear only starting from Work section */
        @media (min-width: 1025px) {
          .main-navbar.nav-in-hero {
            opacity: 0 !important;
            pointer-events: none !important;
            transform: translate(-50%, -26px) !important;
            visibility: hidden !important;
            transition: opacity 0.32s cubic-bezier(0.23, 1, 0.32, 1), transform 0.32s cubic-bezier(0.23, 1, 0.32, 1), visibility 0s linear 0.32s;
          }
          .main-navbar.nav-scrolled {
            opacity: 1 !important;
            pointer-events: auto !important;
            transform: translate(-50%, 0) !important;
            visibility: visible;
            transition: opacity 0.35s cubic-bezier(0.23, 1, 0.32, 1), transform 0.35s cubic-bezier(0.23, 1, 0.32, 1), visibility 0s linear 0s;
          }
        }

        .nav-transparent {
          background: transparent !important;
          backdrop-filter: none !important;
          -webkit-backdrop-filter: none !important;
          box-shadow: none !important;
          border-color: transparent !important;
        }

        @media (max-width: 1024px) {
          .main-navbar {
            position: fixed !important;
            top: 0 !important;
            left: 0 !important;
            right: 0 !important;
            width: 100% !important;
            max-width: 100% !important;
            border-radius: 0 !important;
            border: none !important;
            border-bottom: 1px solid rgba(212, 184, 150, 0.12) !important;
            background: rgba(26, 5, 7, 0.62) !important;
            backdrop-filter: blur(14px) saturate(1.2) !important;
            -webkit-backdrop-filter: blur(14px) saturate(1.2) !important;
            box-shadow: 0 4px 20px rgba(0, 0, 0, 0.2) !important;
            margin: 0 !important;
            will-change: transform, opacity;
            transition: opacity 0.32s cubic-bezier(0.23, 1, 0.32, 1), transform 0.32s cubic-bezier(0.23, 1, 0.32, 1);
          }
          /* Completely hide navbar in Hero section on phone/mobile */
          .main-navbar.nav-in-hero {
            opacity: 0 !important;
            pointer-events: none !important;
            transform: translateY(-100%) !important;
            visibility: hidden !important;
            transition: opacity 0.3s cubic-bezier(0.23, 1, 0.32, 1), transform 0.3s cubic-bezier(0.23, 1, 0.32, 1), visibility 0s linear 0.3s;
          }
          .main-navbar.nav-scrolled {
            opacity: 1 !important;
            pointer-events: auto !important;
            transform: translateY(0) !important;
            visibility: visible !important;
            transition: opacity 0.32s cubic-bezier(0.23, 1, 0.32, 1), transform 0.32s cubic-bezier(0.23, 1, 0.32, 1), visibility 0s linear 0s;
          }
          .main-navbar.nav-transparent {
            background: transparent !important;
            border-bottom: none !important;
            box-shadow: none !important;
            backdrop-filter: none !important;
            -webkit-backdrop-filter: none !important;
          }
        }

        body.hide-navbar .main-navbar {
          display: none !important;
        }
      ` }} />
      {/* Responsive sticky/fixed navbar */}
      <nav
        ref={navRef}
        aria-label="Main navigation"
        className={`main-navbar ${scrolled || isStandalone ? "nav-scrolled" : "nav-in-hero"} ${mobileOpen ? "nav-transparent" : ""}`}
      >
        <div style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 6,
          padding: "0 8px",
          height: 48,
        }}>
          {/* Logo only — no text */}
          <button
            onClick={() => {
              if (pathname !== "/") {
                router.push("/");
                return;
              }
              window.history.pushState(null, "", "/");
              setActiveSection("hero");
              navigatingUntilRef.current = Date.now() + 1200;
              if (window.__lenis) {
                window.__lenis.scrollTo(0, { duration: 1.2 });
              } else {
                window.scrollTo({ top: 0, behavior: "smooth" });
              }
            }}
            style={{
              background: "none", border: "none", cursor: "pointer",
              padding: "6px 10px", display: "flex", alignItems: "center",
              flexShrink: 0,
            }}
            aria-label="Shaadi Pitara — Home"
          >
            <div style={{
              position: "relative", width: 44, height: 30,
              flexShrink: 0,
            }}>
              <Image
                src="/navlogo-exact.webp"
                alt="Shaadipitara logo - Devarsh Jain"
                fill
                sizes="44px"
                style={{ objectFit: "contain" }}
              />
            </div>
          </button>

          {/* Desktop links */}
          <div className="nav-desktop-links items-center gap-1 relative" style={{ display: "flex", alignItems: "center", gap: 2 }}>
            {links.map((l) => {
              const isActive = l.path && pathname === l.path ? true : activeSection === l.sectionId;
              return (
                <button
                  key={l.l}
                  ref={(el) => { if (el) linkRefs.current[l.sectionId] = el; }}
                  onClick={() => go(l.path)}
                  style={{
                    fontFamily: "var(--font-mono)",
                    fontSize: 10,
                    letterSpacing: "0.18em",
                    textTransform: "uppercase",
                    color: isActive
                      ? "#F3E1C4"
                      : "rgba(243, 225, 196, 0.82)",
                    fontWeight: isActive ? 600 : 500,
                    textShadow: "0 1px 3px rgba(0,0,0,0.5)",
                    background: "none",
                    border: "none",
                    padding: "7px 14px",
                    cursor: "pointer",
                    transition: "color 0.3s ease",
                    position: "relative",
                    lineHeight: 1,
                    whiteSpace: "nowrap",
                    borderRadius: 100,
                  }}
                >
                  {l.l}
                </button>
              );
            })}
          </div>

          {/* Desktop CTA — Redirects directly to WhatsApp */}
          <div className="nav-desktop-cta" style={{ display: "flex", alignItems: "center" }}>
            <a
              href={WHATSAPP_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-primary"
              style={{
                padding: "8px 18px",
                fontSize: 9,
                borderRadius: 100,
                letterSpacing: "0.18em",
                margin: "0 6px",
                textDecoration: "none",
                display: "inline-flex",
                alignItems: "center",
                background: "#F3E1C4",
                color: "var(--brand-maroon-dark)",
              }}
            >
              Let&apos;s Connect
            </a>
          </div>

          {/* Mobile hamburger */}
          <button
            className="nav-hamburger"
            onClick={() => setMobileOpen(!mobileOpen)}
            aria-label={mobileOpen ? "Close menu" : "Open menu"}
            aria-expanded={mobileOpen}
            style={{
              background: "none", border: "none",
              cursor: "pointer", padding: "0 8px",
              display: "flex", flexDirection: "column", gap: 5,
              zIndex: 300,
              width: 36, height: 36,
              alignItems: "center", justifyContent: "center",
              flexShrink: 0,
            }}
          >
            <span style={{
              display: "block", width: 18, height: 1.5,
              background: "#F3E1C4",
              transition: "all 0.4s cubic-bezier(0.23,1,0.32,1)",
              transform: mobileOpen ? "rotate(45deg) translate(4px, 4px)" : "none",
              transformOrigin: "center",
              borderRadius: 1,
            }} />
            <span style={{
              display: "block", width: 18, height: 1.5,
              background: "#F3E1C4",
              transition: "all 0.35s cubic-bezier(0.23,1,0.32,1)",
              opacity: mobileOpen ? 0 : 1,
              transform: mobileOpen ? "scaleX(0)" : "scaleX(1)",
              borderRadius: 1,
            }} />
            <span style={{
              display: "block", width: 18, height: 1.5,
              background: "#F3E1C4",
              transition: "all 0.4s cubic-bezier(0.23,1,0.32,1)",
              transform: mobileOpen ? "rotate(-45deg) translate(4px, -4px)" : "none",
              transformOrigin: "center",
              borderRadius: 1,
            }} />
          </button>
        </div>
      </nav>

      {/* Mobile full-screen menu */}
      {mobileOpen && (
        <div
          style={{
            position: "fixed", inset: 0, zIndex: 150,
            overflow: "hidden",
            backgroundColor: "#3A0B0E",
            backgroundImage: "url(/seamless-texture.webp)",
            backgroundRepeat: "repeat",
            backgroundSize: "600px 600px",
            backgroundPosition: "0 0",
            display: "flex", flexDirection: "column",
            alignItems: "center", justifyContent: "center",
            padding: "max(24px, env(safe-area-inset-top)) max(24px) max(24px, env(safe-area-inset-bottom))",
            opacity: menuReady ? 1 : 0,
            transition: "opacity 0.4s cubic-bezier(0.23,1,0.32,1)",
          }}
          role="dialog"
          aria-modal="true"
          aria-label="Mobile navigation"
          onClick={(e) => { if (e.target === e.currentTarget) setMobileOpen(false); }}
        >
          <div style={{
            position: "relative",
            zIndex: 10,
            display: "flex", flexDirection: "column",
            alignItems: "center",
            width: "100%", maxWidth: 320,
            gap: 2,
          }}>
            {links.map((l, i) => (
              <button
                key={l.l}
                onClick={() => go(l.path)}
                style={{
                  fontFamily: "var(--font-display)",
                  fontSize: "clamp(30px, 7vw, 42px)",
                  fontWeight: 400,
                  color: (l.path && pathname === l.path) || activeSection === l.sectionId
                    ? "#F3E1C4"
                    : "rgba(243, 225, 196, 0.85)",
                  background: "none",
                  border: "none",
                  borderBottom: i < links.length - 1 ? "1px solid rgba(212,184,150,0.08)" : "none",
                  cursor: "pointer",
                  padding: "16px 0",
                  width: "100%",
                  textAlign: "center",
                  opacity: menuReady ? 1 : 0,
                  transform: menuReady ? "translateY(0)" : "translateY(20px)",
                  transition: `all 0.55s cubic-bezier(0.23,1,0.32,1) ${i * 0.06}s`,
                }}
              >
                {l.l}
              </button>
            ))}
            <div style={{
              marginTop: 36,
              opacity: menuReady ? 1 : 0,
              transform: menuReady ? "translateY(0)" : "translateY(20px)",
              transition: "all 0.55s cubic-bezier(0.23,1,0.32,1) 0.24s",
            }}>
              <a
                href={WHATSAPP_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-primary"
                style={{
                  padding: "14px 40px",
                  textDecoration: "none",
                  display: "inline-block",
                  background: "#F3E1C4",
                  color: "var(--brand-maroon-dark)",
                  borderRadius: 100,
                }}
              >
                Let&apos;s Connect
              </a>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
