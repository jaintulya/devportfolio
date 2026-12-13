"use client";
import { useRef, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import MobileMemoryStack from "./MobileMemoryStack";
import { lenisRef } from "@/components/SmoothScroll";

gsap.registerPlugin(ScrollTrigger);

/* ─── Timeline data ─── */
const timelineStops = [
  { title: "College",      body: "A reel unexpectedly went viral." },
  { title: "Confidence",   body: "People connecting with the work changed the pace." },
  { title: "Food Creators",body: "Real projects brought real learning." },
  { title: "Struggle",     body: "Uncertainty, experiments and figuring it out." },
  { title: "Storytelling", body: "Learning how to make people feel something." },
];

/* ─── Moments data (8 matched Vercel wedding reels + relatable lines for hover video & click modal) ─── */
const moments = [
  {
    key: "chaos",
    label: "The chaos",
    videoUrl: "/reels/DfZaLrdTG76.mp4",
    poster: "/thumbnails/DfZaLrdTG76.webp",
    relationLines:
      "Safety pins missing, baraat running behind schedule, and everyone shouting different instructions at once — yet those unplanned moments become the stories everyone still laughs about years later.",
  },
  {
    key: "laugh",
    label: "The laughter",
    videoUrl: "/reels/DeR1Ab7MQKK.mp4",
    poster: "/thumbnails/DeR1Ab7MQKK.webp",
    relationLines:
      "Not the polite camera smiles — the real, breathless belly laughs when a cousin whispers a joke mid-ritual and nobody can hold a straight face anymore.",
  },
  {
    key: "emotional",
    label: "The emotional",
    videoUrl: "/reels/DgwZbWLzo78.mp4",
    poster: "/thumbnails/DgwZbWLzo78.webp",
    relationLines:
      "A single glance across the mandap, trembling hands between vows, and the quiet lump in your throat you promised yourself wouldn’t show — right when forever starts feeling real.",
  },
  {
    key: "parents",
    label: "The parents",
    videoUrl: "/reels/DaAmOPWMy0B.mp4",
    poster: "/thumbnails/DaAmOPWMy0B.webp",
    relationLines:
      "Holding everything together behind the scenes with the bravest smile all week — until that one moment during kanyadaan or vidaai when their proud eyes finally speak.",
  },
  {
    key: "cousins",
    label: "The cousins",
    videoUrl: "/reels/DgteaanBYvf.mp4",
    poster: "/thumbnails/DgteaanBYvf.webp",
    relationLines:
      "The loud backstage hype crew, midnight sangeet rehearsals, and friends who celebrate your wedding like their own festival — half the magic happens only because they showed up.",
  },
  {
    key: "talks",
    label: "The conversations",
    videoUrl: "/reels/DfMvmhVzEyr.mp4",
    poster: "/thumbnails/DfMvmhVzEyr.webp",
    relationLines:
      "Quick whispered check-ins between ceremonies, holding hands behind crowded rooms, and soft promises nobody else overhears — tiny pauses that turn priceless decades later.",
  },
  {
    key: "madness",
    label: "The madness",
    videoUrl: "/reels/Dgm_bvXMfNK.mp4",
    poster: "/thumbnails/Dgm_bvXMfNK.webp",
    relationLines:
      "Torn kurtas, colour clouds, confetti in your hair, and midnight dance floors where nobody cares how their outfit looks anymore — pure, unfiltered celebration.",
  },
  {
    key: "happy",
    label: "The happiness",
    videoUrl: "/reels/DgsjUzhqHZS.mp4",
    poster: "/thumbnails/DgsjUzhqHZS.webp",
    relationLines:
      "When every worry melts into music, rose petals, and warm hugs from everyone you love — that unmistakable glow of knowing you are right where you belong.",
  },
];

/* ─── Orbit removed — Shaadi Pitara logo centered in story hero ─── */

/* ─── SVG path: clearly curved ("tdha") line passing through all 5 dot centers ─── */
// viewBox 0 0 1000 62, Y center = 31
// Dots: x=80, 285, 490, 695, 900  (all Y=31)
// Path goes through each dot center with a visible S-curve
const pathD =
  "M 8 31 " +
  "C 44 31, 68 22, 80 31 " +   // gentle dip to dot 1
  "C 130 38, 240 44, 285 31 " + // rise back up to dot 2
  "C 335 20, 440 18, 490 31 " + // down again to dot 3
  "C 540 44, 640 46, 695 31 " + // up to dot 4
  "C 745 18, 860 20, 900 31 " + // down to dot 5
  "C 946 40, 974 42, 992 31";

/* ═══════════════════════════════════════════════
   MAIN COMPONENT
   ═══════════════════════════════════════════════ */
export default function StorySection() {
  const [reducedMotion, setReducedMotion] = useState(false);
  const [hoveredMoment, setHoveredMoment] = useState(null);
  const [activeMomentModal, setActiveMomentModal] = useState(null);
  const [mounted, setMounted] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const modalVideoRef = useRef(null);
  const hoverVideoRef = useRef(null);

  useEffect(() => {
    setMounted(true);
    const check = () => setIsMobile(window.innerWidth <= 768);
    check();
    window.addEventListener("resize", check);
    return () => window.removeEventListener("resize", check);
  }, []);

  // Unmute hover preview video with sound (gracefully falls back to muted only if browser blocks before first page click)
  useEffect(() => {
    if (!hoveredMoment) return;
    const vid = hoverVideoRef.current;
    if (!vid) return;
    let cancelled = false;
    (async () => {
      try {
        vid.muted = false;
        await vid.play();
      } catch {
        if (cancelled) return;
        try {
          vid.muted = true;
          await vid.play();
        } catch {}
      }
    })();
    const unmuteOnGesture = () => {
      if (hoverVideoRef.current && hoverVideoRef.current.muted) {
        hoverVideoRef.current.muted = false;
      }
    };
    window.addEventListener("pointerdown", unmuteOnGesture, { once: true });
    return () => {
      cancelled = true;
      window.removeEventListener("pointerdown", unmuteOnGesture);
      try {
        vid.pause();
      } catch {}
    };
  }, [hoveredMoment]);

  const openMomentModal = (m) => {
    setHoveredMoment(null);
    setActiveMomentModal(m);
    if (typeof document !== "undefined") {
      document.documentElement.style.overflow = "hidden";
      document.body.style.overflow = "hidden";
      document.body.classList.add("hide-navbar");
      window.__lenis?.stop();
      lenisRef.current?.stop();
    }
  };

  const closeMomentModal = () => {
    setActiveMomentModal(null);
    if (modalVideoRef.current) {
      try {
        modalVideoRef.current.pause();
        modalVideoRef.current.currentTime = 0;
      } catch {}
    }
    if (typeof document !== "undefined") {
      document.documentElement.style.overflow = "";
      document.body.style.overflow = "";
      document.body.classList.remove("hide-navbar");
      window.__lenis?.start();
      lenisRef.current?.start();
    }
  };

  // Start unmuted playback when a moment card modal opens; fallback cleanly to muted if browser blocks
  useEffect(() => {
    if (!activeMomentModal) return;
    const vid = modalVideoRef.current;
    if (!vid) return;
    let cancelled = false;
    (async () => {
      try {
        vid.muted = false;
        await vid.play();
      } catch {
        if (cancelled) return;
        try {
          vid.muted = true;
          await vid.play();
        } catch {}
      }
    })();
    const onKey = (e) => {
      if (e.key === "Escape") closeMomentModal();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      cancelled = true;
      window.removeEventListener("keydown", onKey);
      try {
        vid.pause();
      } catch {}
    };
  }, [activeMomentModal]);

  useEffect(() => {
    return () => {
      if (typeof document !== "undefined") {
        document.documentElement.style.overflow = "";
        document.body.style.overflow = "";
        document.body.classList.remove("hide-navbar");
        window.__lenis?.start();
        lenisRef.current?.start();
      }
    };
  }, []);

  /* Story hero refs */
  const rootRef           = useRef(null);
  const storyHeroRef      = useRef(null);
  const orbitRef          = useRef(null);

  /* Pinned scene refs */
  const headRef           = useRef(null);
  const sceneRef          = useRef(null);
  const note1Ref          = useRef(null);
  const note2Ref          = useRef(null);

  /* Journey / timeline refs */
  const journeyPinRef     = useRef(null);
  const journeyHeadRef    = useRef(null);
  const routeRef          = useRef(null);
  const pathRef           = useRef(null);
  const detailTextRef     = useRef(null);  // ref for the detail text paragraph only

  /* ─── Reduced motion ─── */
  useEffect(() => {
    if (typeof window === "undefined") return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReducedMotion(mq.matches);
    const handler = (e) => setReducedMotion(e.matches);
    mq.addEventListener?.("change", handler);
    return () => mq.removeEventListener?.("change", handler);
  }, []);

  /* ══════════════════════════════════════════
     GSAP — SCROLL-PINNED TIMELINE ANIMATION (ONLY ON 2ND IMAGE / TIMELINE)
     The Journey locks in place while the user scrolls; line draws and points activate;
     only advances to the next section when the full line is drawn; scrubs backward on reverse.
     ══════════════════════════════════════════ */
  useEffect(() => {
    const mm = gsap.matchMedia();

    mm.add("(min-width: 769px)", () => {
      if (journeyPinRef.current && routeRef.current && pathRef.current) {
        const path = pathRef.current;
        let length = 1000;
        try {
          length = path.getTotalLength() || 1000;
        } catch (e) {}

        const stops = routeRef.current.querySelectorAll(".js-tstop");

        if (reducedMotion) {
          gsap.set(path, { visibility: "visible", strokeDasharray: length, strokeDashoffset: 0 });
          stops.forEach((stop) => {
            const dot = stop.querySelector(".tstop-dot");
            const texts = stop.querySelectorAll(".tstop-num, .tstop-title, .tstop-body");
            if (dot) gsap.set(dot, { scale: 1, opacity: 1 });
            if (texts.length) gsap.set(texts, { opacity: 1, y: 0 });
          });
          return;
        }

        // Make path visible (was hidden in CSS to prevent gray flash on load)
        // then set dashoffset so the line starts completely undrawn
        gsap.set(path, {
          visibility: "visible",
          strokeDasharray: length,
          strokeDashoffset: length,
        });

        // Hide all 5 stops initially
        stops.forEach((stop) => {
          const dot = stop.querySelector(".tstop-dot");
          const texts = stop.querySelectorAll(".tstop-num, .tstop-title, .tstop-body");
          if (dot) gsap.set(dot, { scale: 0, opacity: 0 });
          if (texts.length) gsap.set(texts, { opacity: 0, y: 14 });
        });

        // Pinned timeline:
        // Section locks on screen until line is 100% drawn and all points have appeared!
        const tl = gsap.timeline({
          scrollTrigger: {
            trigger: journeyPinRef.current,
            start: "top top",
            end: "+=1300",
            pin: true,
            scrub: 0.8,
            anticipatePin: 1,
            invalidateOnRefresh: true,
          },
        });

        // Draw the curved SVG line from start to finish
        tl.to(path, {
          strokeDashoffset: 0,
          ease: "none",
          duration: 1,
        }, 0);

        // Milestone timings for the 5 stops along the line
        // Stop 01 (College): x=80 -> ~0.12
        // Stop 02 (Confidence): x=285 -> ~0.32
        // Stop 03 (Food Creators): x=490 -> ~0.52
        // Stop 04 (Struggle): x=695 -> ~0.72
        // Stop 05 (Storytelling): x=900 -> ~0.92
        const stopTimings = [0.12, 0.32, 0.52, 0.72, 0.92];

        stopTimings.forEach((t, i) => {
          const stop = stops[i];
          if (!stop) return;
          const dot = stop.querySelector(".tstop-dot");
          const texts = stop.querySelectorAll(".tstop-num, .tstop-title, .tstop-body");

          if (dot) {
            tl.to(dot, {
              scale: 1,
              opacity: 1,
              boxShadow: "0 0 0 10px rgba(124,41,45,0.22), 0 0 0 1px rgba(124,41,45,0.45)",
              ease: "back.out(2)",
              duration: 0.08,
            }, t - 0.04);
          }

          if (texts.length) {
            tl.to(texts, {
              opacity: 1,
              y: 0,
              stagger: 0.02,
              ease: "power2.out",
              duration: 0.08,
            }, t - 0.02);
          }
        });
      }
    });

    return () => mm.revert();
  }, [reducedMotion]);

  const activePreviewMoment = moments.find((m) => m.key === hoveredMoment) || null;

  /* ══════════════════════════════════════════
     RENDER
     ══════════════════════════════════════════ */
  return (
    <>
    <style dangerouslySetInnerHTML={{ __html: `
      @media (max-width: 768px) { .desktop-story-section { display: none; } }
      @media (min-width: 769px) { .mobile-memory-stack { display: none; } }
      .jreveal {
        opacity: 1;
        transform: none;
      }
    ` }} />
    <div id="story">
    <div className="desktop-story-section">
    <section
      ref={rootRef}
      className="journey-section"
      style={{
        position: "relative",
        color: "var(--brand-maroon-dark)",
        overflow: "hidden",
      }}
    >

      {/* ═══════════════════════════════════
          PART 1 — STORY HERO  (How Shadi Pitara started. + Orbit)
         ═══════════════════════════════════ */}
      <div
        className="jreveal"
        style={{
          position: "relative",
          background: "#FDF4E5",
          padding: "clamp(60px, 7vw, 100px) clamp(16px, 4vw, 48px) clamp(40px, 5.5vw, 75px)",
          overflow: "hidden",
          color: "var(--brand-maroon-dark)",
        }}
      >


        <div
          ref={storyHeroRef}
          style={{
            maxWidth: 1180,
            margin: "0 auto",
            width: "100%",
            display: "grid",
            gridTemplateColumns: "1.15fr 0.85fr",
            gap: "clamp(24px, 5vw, 64px)",
            alignItems: "center",
            position: "relative",
            zIndex: 3,
          }}
        >
          {/* Left — copy */}
          <div style={{ position: "relative", zIndex: 3 }}>
            <div className="jreveal" style={{
              fontFamily: "var(--font-mono)", fontSize: 10,
              letterSpacing: "0.18em", textTransform: "uppercase",
              color: "var(--brand-maroon-dark)",
              opacity: 0.85,
              marginBottom: 22,
              fontWeight: 500,
            }}>
              THE STORY BEHIND SHAADI PITARA
            </div>
            <h2 className="c-heading on-light" style={{
              margin: "0 0 24px",
              lineHeight: 1.06,
              paddingBottom: 4,
              color: "var(--brand-maroon-dark)",
            }}>
              How Shaadi<br /><i style={{ color: "#A86F3E" }}>Pitara started.</i>
            </h2>
            <p className="jreveal" style={{
              maxWidth: 440,
              color: "rgba(58, 13, 16, 0.75)",
              fontSize: 15, lineHeight: 1.9, margin: "0 0 32px",
            }}>
              It started with a simple love for capturing everything around me. A
              phone, Snapchat, random moments, editing, sharing, and slowly, a
              feeling that this could become something more.
            </p>
            <button
              className="jreveal"
              onClick={() => document.getElementById("story-begin")?.scrollIntoView({ behavior: "smooth" })}
              style={{
                border: "1.5px solid var(--brand-maroon-dark)",
                background: "transparent",
                color: "var(--brand-maroon-dark)",
                padding: "14px 28px",
                fontFamily: "var(--font-mono)", fontSize: 10,
                letterSpacing: "0.18em", textTransform: "uppercase",
                cursor: "pointer",
                display: "flex", alignItems: "center", gap: 12,
                transition: "all 0.4s cubic-bezier(0.23, 1, 0.32, 1)",
                fontWeight: 600,
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.backgroundColor = "#3A0B0E";
                e.currentTarget.style.backgroundImage = "url(/seamless-texture.webp)";
                e.currentTarget.style.backgroundRepeat = "repeat";
                e.currentTarget.style.backgroundSize = "360px 360px";
                e.currentTarget.style.color = "#F6E5CB";
                e.currentTarget.style.borderColor = "var(--brand-maroon-dark)";
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.backgroundColor = "transparent";
                e.currentTarget.style.backgroundImage = "none";
                e.currentTarget.style.color = "var(--brand-maroon-dark)";
                e.currentTarget.style.borderColor = "var(--brand-maroon-dark)";
              }}
            >
              Enter the story <span style={{ fontSize: 14 }}>↓</span>
            </button>
          </div>

          {/* Right — logo */}
          <div
            ref={orbitRef}
            style={{
              position: "relative",
              width: "min(400px, 36vw)",
              aspectRatio: "1/1",
              margin: "0 auto",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <img
              src="/only-red-and-shaadi-pitara-text-logo.webp"
              alt="Shaadipitara logo - Devarsh Jain"
              width={1254}
              height={1254}
              loading="lazy"
              decoding="async"
              style={{
                position: "relative",
                width: "100%",
                height: "100%",
                objectFit: "contain",
                display: "block",
                filter: "drop-shadow(0 16px 36px rgba(94, 24, 28, 0.10))",
              }}
            />
          </div>
        </div>
      </div>

      {/* ═══════════════════════════════════
          PART 2 — THE BEGINNING
          Solid dark background — cream text always readable
         ═══════════════════════════════════ */}
      <div
        id="story-begin"
        ref={sceneRef}
        style={{
          position: "relative",
          backgroundColor: "#3A0B0E",
          backgroundImage: "url(/seamless-texture.webp)",
          backgroundRepeat: "repeat",
          backgroundSize: "600px 600px",
          backgroundPosition: "0 0",
          color: "var(--brand-cream)",
          padding: "clamp(45px, 6vw, 85px) clamp(16px, 4vw, 48px) clamp(60px, 8vw, 110px)",
          overflow: "hidden",
        }}
      >


        <div style={{
          maxWidth: 1180,
          margin: "0 auto",
          width: "100%",
          display: "grid",
          gridTemplateColumns: "1fr 1fr",
          gap: "clamp(32px, 6vw, 80px)",
          alignItems: "center",
          position: "relative",
          zIndex: 3,
        }}>
          {/* Left — narrative */}
          <div
            ref={headRef}
            style={{
              position: "relative",
              zIndex: 20,
            }}
          >
            <div style={{
              fontFamily: "var(--font-mono)", fontSize: 10,
              letterSpacing: "0.14em", textTransform: "uppercase",
              color: "#c9aa9e", display: "block", marginBottom: 16,
            }}>THE BEGINNING</div>
            <h2 style={{
              fontFamily: "'Cormorant Garamond', Georgia, serif",
              fontWeight: 500,
              fontSize: "clamp(48px, 7vw, 105px)",
              lineHeight: 1.06,
              paddingBottom: 4,
              letterSpacing: "-0.04em",
              margin: "0 0 24px",
              color: "var(--brand-cream)",
            }}>
              Something done for fun became{" "}
              <span style={{ color: "#d4b3a8", fontStyle: "italic" }}>something more.</span>
            </h2>
            <p style={{ maxWidth: 480, color: "#d2b3a8", fontSize: 15, lineHeight: 1.9, margin: "0 0 14px" }}>
              I would shoot almost anything that caught my attention, put it together
              on Snapchat, edit it and share it. Soon my friends started noticing.
            </p>
            <p style={{
              maxWidth: 480, color: "#d2b3a8", fontSize: 18, lineHeight: 1.9,
              margin: 0,
            }}>
              Whenever something happened, I heard:{" "}
              <span style={{
                color: "#F6E5CB", fontWeight: 500, fontStyle: "italic",
                fontFamily: "'Cormorant Garamond', Georgia, serif", fontSize: 21,
              }}>
                "Tu hi story laga diya kar, tu achhe se edit karta hai."
              </span>
            </p>
          </div>

          {/* Right — wedding photos */}
          <div style={{
            position: "relative",
            width: "clamp(290px, 40vw, 520px)",
            height: "clamp(340px, 46vw, 590px)",
            marginLeft: "auto",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}>
            <img
              src="/storylastright.webp"
              alt="Cinematic wedding storytelling frame — Shaadi Pitara"
              width={1371}
              height={1148}
              loading="lazy"
              decoding="async"
              style={{
                width: "100%",
                height: "100%",
                objectFit: "contain",
                display: "block",
              }}
            />
          </div>
        </div>
      </div>

        {/* ═══════════════════════════════════
            PART 3 — THE JOURNEY  (timeline with tdha curved line)
           ═══════════════════════════════════ */}
        <div
          ref={journeyPinRef}
          style={{
            position:"relative",
            zIndex:5,
            padding:"clamp(50px, 8vh, 100px) clamp(16px,4vw,48px)",
            background:"var(--brand-ivory)",
            color:"var(--brand-maroon-dark)",
            minHeight: "100vh",
            display: "flex",
            flexDirection: "column",
            justifyContent: "center",
          }}
        >
          <div style={{ maxWidth:1180,margin:"0 auto" }}>
            {/* Journey header */}
            <div
              ref={journeyHeadRef}
              className="jreveal"
              style={{
                display:"grid",
                gridTemplateColumns:"1.2fr .8fr",
                gap:"clamp(20px,5vw,60px)",
                alignItems:"end",
                marginBottom:"clamp(48px,6vw,72px)",
              }}
            >
              <div>
                <div className="jreveal" style={{
                  fontFamily:"var(--font-mono)",fontSize:10,
                  letterSpacing:".14em",textTransform:"uppercase",
                  color:"#3A0B0E",display:"block",marginBottom:18,
                }}>THE JOURNEY</div>
                <h2 style={{
                  fontFamily:"'Cormorant Garamond',Georgia,serif",
                  fontWeight:500,
                  fontSize:"clamp(52px,7.5vw,105px)",
                  lineHeight:1.06,
                  paddingBottom:4,
                  letterSpacing:"-0.04em",
                  margin:0,
                  color:"#3A0B0E",
                }}>Learning by<br />making.</h2>
              </div>
              <p className="jreveal" style={{
                maxWidth:380,
                color:"#3A0B0E",fontSize:14,
                lineHeight:1.85,margin:0,
              }}>
                What began casually slowly became professional exploration. College,
                a viral reel, food creators, struggle, experimenting and learning,
                every phase added something.
              </p>
            </div>

            {/* Timeline route — clearly curved ("tdha") line */}
            <div
              ref={routeRef}
              style={{
                position:"relative",
                height:240,
                marginTop:"2vw",
              }}
            >
              {/* SVG curved line — passes through ALL 5 dot centers */}
              <svg
                aria-hidden="true"
                viewBox="0 0 1000 62"
                preserveAspectRatio="none"
                style={{
                  position:"absolute",left:0,top:28,
                  width:"100%",height:62,
                  overflow:"visible",pointerEvents:"none",zIndex:1,
                }}
              >
                {/* Visible curved stroke — animated directly with scroll; starts invisible so no gray flash */}
                <path
                  ref={pathRef}
                  d={pathD}
                  fill="none"
                  stroke="#7C292D"
                  strokeWidth="3.2"
                  strokeLinecap="round"
                  style={{ visibility: "hidden" }}
                />
              </svg>

              {/* 5 timeline stops — ALL on same horizontal Y baseline */}
              {timelineStops.map((stop, i) => (
                <div
                  key={stop.title}
                  className="js-tstop"
                  style={{
                    position:"absolute",
                    top: 28,
                    width:"18%",
                    textAlign:"center",
                    zIndex:2,
                    left: [0, "20.5%", "41%", "61.5%", "82%"][i],
                  }}
                >
                  <span
                    className="tstop-num"
                    style={{
                      display:"block",
                      fontFamily:"var(--font-mono)",fontSize:10.5,
                      letterSpacing:".14em",
                      color:"#280508",
                      fontWeight: 700,
                      marginBottom:14,textTransform:"uppercase",
                    }}
                  >
                    {String(i+1).padStart(2,"0")}
                  </span>
                  <div
                    className="tstop-dot"
                    style={{
                      width:16,height:16,borderRadius:"50%",
                      background:"#3A0B0E",
                      margin:"0 auto 22px",
                      boxShadow:"0 0 0 8px rgba(124,41,45,0.12),0 0 0 1px rgba(124,41,45,0.30)",
                      position:"relative",zIndex:3,
                      cursor:"default",
                      transformOrigin:"center center",
                    }}
                  />
                  <h3
                    className="tstop-title"
                    style={{
                      fontFamily:"'Cormorant Garamond',Georgia,serif",
                      fontWeight:700,fontSize:33,lineHeight:1.1,
                      paddingBottom:2,
                      margin:"0 0 8px",color:"#280508",
                    }}
                  >
                    {stop.title}
                  </h3>
                  <p
                    className="tstop-body"
                    style={{
                      fontFamily:"var(--font-body)",fontSize:13,
                      fontWeight: 600,
                      lineHeight:1.6,color:"#1D0507",
                      margin:0,maxWidth:170,marginLeft:"auto",marginRight:"auto",
                    }}
                  >
                    {stop.body}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* ═══════════════════════════════════
            PART 4 — THE MOMENTS BETWEEN  (8 interactive pills)
           ═══════════════════════════════════ */}
        <div
          id="moments"
          style={{
            background:"#FEF5E6",
            padding:"clamp(80px,12vw,160px) clamp(16px,4vw,48px)",
          }}
        >
          <div style={{
            maxWidth:1180,margin:"0 auto",
            display:"grid",
            gridTemplateColumns:"minmax(260px,.72fr) minmax(280px,1fr)",
            gap:"clamp(24px,7vw,80px)",
            alignItems:"start",
          }}>
            {/* Left — sticky editorial copy */}
            <div style={{ position:"sticky",top:"15vh" }}>
              <div style={{
                fontFamily:"var(--font-mono)",fontSize:10,
                letterSpacing:".14em",textTransform:"uppercase",
                color:"#3A0B0E",marginBottom:20,
              }}>THE MOMENTS BETWEEN</div>
              <h2 style={{
                fontFamily:"'Cormorant Garamond',Georgia,serif",
                fontWeight:500,
                fontSize:"clamp(48px,7vw,100px)",
                lineHeight:1.06,
                paddingBottom:4,
                letterSpacing:"-0.04em",
                margin:"0 0 20px",
                color:"var(--brand-maroon-dark)",
              }}>
                What makes a wedding{" "}
                <span style={{color:"#3A0B0E",fontStyle:"italic"}}>feel like a wedding.</span>
              </h2>
              <p style={{
                color:"#3A0B0E",fontSize:14,lineHeight:1.9,
                maxWidth:360,margin:0,opacity:0.85,
              }}>
                The chaos behind the scenes. The laughter, emotion, parents, cousins,
                tiny conversations, madness and happiness, all the things that may
                never become the hero frame, but become the memory.
              </p>
            </div>

            {/* Right — 8 moment cards (hover auto-plays silent control-free preview video left/right; click opens video + relatable lines) */}
            <div style={{ position:"relative" }}>
              <div
                onMouseLeave={() => setHoveredMoment(null)}
                style={{
                  display:"grid",
                  gridTemplateColumns:"1fr 1fr",
                  gap:12,
                }}
              >
                {moments.map((m, idx) => {
                  const isActive = m.key === hoveredMoment;
                  const openRight = idx % 2 === 0;
                  const rowIdx = Math.floor(idx / 2);
                  // Keep floating video strictly within the 4-row grid bounds so top cards never clip under Navbar
                  const verticalAnchor =
                    rowIdx === 0
                      ? { top: 0 }
                      : rowIdx === 1
                        ? { top: -48 }
                        : rowIdx === 2
                          ? { bottom: -48 }
                          : { bottom: 0 };
                  return (
                    <div
                      key={m.key}
                      role="button"
                      tabIndex={0}
                      aria-label={`Watch ${m.label} story reel`}
                      onClick={() => openMomentModal(m)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          openMomentModal(m);
                        }
                      }}
                      onMouseEnter={() => setHoveredMoment(m.key)}
                      onFocus={() => setHoveredMoment(m.key)}
                      onBlur={() => setHoveredMoment(null)}
                      style={{
                        position:"relative",
                        minHeight:116,
                        cursor:"pointer",
                        outline:"none",
                        zIndex: isActive ? 50 : 1,
                      }}
                    >
                      {/* Inner clipped pill body */}
                      <div
                        style={{
                          position:"relative",
                          width:"100%",
                          height:"100%",
                          minHeight:116,
                          border:"1px solid rgba(91,23,27,0.18)",
                          backgroundColor: isActive ? "#3A0B0E" : "#F4E2C5",
                          backgroundImage: isActive ? "url(/seamless-texture.webp)" : "none",
                          backgroundRepeat: "repeat",
                          backgroundSize: "360px 360px",
                          backgroundPosition: "0 0",
                          color: isActive ? "var(--brand-cream)" : "var(--brand-maroon-dark)",
                          padding:20,
                          display:"flex",alignItems:"flex-end",justifyContent:"space-between",
                          overflow:"hidden",textAlign:"left",
                          transition:
                            "background-color 0.35s ease, color 0.35s ease," +
                            "transform 0.35s cubic-bezier(0.2,0.8,0.2,1), box-shadow 0.35s ease",
                          transform: isActive ? "translateY(-4px)" : "none",
                          boxShadow: isActive ? "0 16px 36px rgba(91,23,27,0.22)" : "none",
                        }}
                      >
                        <div style={{
                          position:"absolute",width:120,height:120,borderRadius:"50%",
                          right:-28,top:-28,
                          background:"#3A0B0E",
                          opacity: isActive ? 0.18 : 0.06,
                          transition:"opacity 0.35s ease, transform 0.45s ease",
                          transform: isActive ? "scale(2.8)" : "scale(1)",
                        }} />
                        <span style={{
                          fontFamily:"'Cormorant Garamond',Georgia,serif",
                          fontWeight:500,fontSize:32,lineHeight:1.1,
                          paddingBottom:2,
                          position:"relative",zIndex:2,
                          transition:"color 0.35s ease",
                        }}>{m.label}</span>
                        <span style={{
                          position:"absolute",right:18,top:18,fontSize:14,
                          color: isActive ? "rgba(255,246,231,0.80)" : "rgba(91,23,27,0.35)",
                          transition:"transform 0.35s ease, color 0.35s ease",
                          transform: isActive ? "translate(3px,-3px)" : "none",
                          zIndex:2,
                        }}>→</span>
                      </div>

                      {/* Pure control-free unmuted hover video on left/right side */}
                      {isActive && (
                        <div
                          aria-hidden="true"
                          style={{
                            position:"absolute",
                            ...verticalAnchor,
                            ...(openRight
                              ? { left:"calc(100% + 14px)" }
                              : { right:"calc(100% + 14px)" }),
                            width:196,
                            aspectRatio:"9 / 16",
                            borderRadius:12,
                            overflow:"hidden",
                            background:"#120305",
                            boxShadow:"0 22px 52px rgba(24,4,6,0.34)",
                            pointerEvents:"none",
                            zIndex:60,
                            animation: openRight
                              ? "spFloatRight 0.22s cubic-bezier(0.22,1,0.36,1) both"
                              : "spFloatLeft 0.22s cubic-bezier(0.22,1,0.36,1) both",
                          }}
                        >
                          <video
                            ref={hoverVideoRef}
                            key={m.key}
                            src={m.videoUrl}
                            poster={m.poster}
                            autoPlay
                            loop
                            playsInline
                            preload="auto"
                            controls={false}
                            disablePictureInPicture
                            style={{
                              width:"100%",
                              height:"100%",
                              objectFit:"cover",
                              display:"block",
                              pointerEvents:"none",
                            }}
                          />
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
              <style dangerouslySetInnerHTML={{ __html: `@keyframes spFloatRight { from { opacity: 0; transform: translateX(-8px) scale(0.96); } to { opacity: 1; transform: translateX(0) scale(1); } } @keyframes spFloatLeft { from { opacity: 0; transform: translateX(8px) scale(0.96); } to { opacity: 1; transform: translateX(0) scale(1); } }` }} />
            </div>
          </div>
        </div>

        {/* ═══════════════════════════════════
            PART 5 — THE IDEA  (philosophy)
           ═══════════════════════════════════ */}
        <div style={{
          minHeight:"90vh",
          background:"#F4E2C5",
          display:"grid",placeItems:"center",
          textAlign:"center",
          padding:"clamp(80px,11vw,160px) clamp(16px,4vw,48px)",
          overflow:"hidden",
        }}>
          <div style={{ maxWidth:1100,margin:"auto" }}>
            <div style={{
              fontFamily:"var(--font-mono)",fontSize:10,
              letterSpacing:".14em",textTransform:"uppercase",
              color:"#3A0B0E",marginBottom:28,
            }}>THE IDEA</div>

            <h2 style={{
              fontFamily:"'Cormorant Garamond',Georgia,serif",
              fontWeight:500,
              fontSize:"clamp(52px,8vw,116px)",
              lineHeight:1.06,
              paddingBottom:6,
              letterSpacing:"-0.045em",
              margin:"0 0 36px",
              color:"var(--brand-maroon-dark)",
            }}>
              <span style={{display:"block",paddingBottom:"0.06em"}}>
                <span className="jreveal" style={{display:"block"}}>
                  We don&apos;t just capture the{" "}
                  <span style={{fontStyle:"italic",color:"#3A0B0E"}}>moment.</span>
                </span>
              </span>
              <span style={{display:"block",paddingBottom:"0.06em"}}>
                <span className="jreveal" style={{display:"block"}}>
                  We capture the
                </span>
              </span>
              <span style={{display:"block",paddingBottom:"0.06em"}}>
                <span className="jreveal" style={{display:"block"}}>
                  <span style={{fontStyle:"italic",color:"#3A0B0E"}}>story behind</span> it.
                </span>
              </span>
            </h2>

            <p className="jreveal" style={{
              maxWidth:680,color:"#3A0B0E",
              fontSize:15,lineHeight:1.9,margin:"0 auto",opacity:0.85,
            }}>
              Our content is raw, real, spontaneous and alive, capturing the emotional, fun and
              candid side that might never make the final wedding album, but is often
              what people remember most.
            </p>
          </div>
        </div>

        {/* ═══════════════════════════════════
            PART 6 — WHY IT MATTERS  (split editorial layout)
           ═══════════════════════════════════ */}
        <div style={{
          background:"var(--brand-ivory)",
          padding:"clamp(80px,11vw,160px) clamp(16px,4vw,48px)",
        }}>
          <div style={{
            maxWidth:1180,margin:"0 auto",
            display:"grid",
            gridTemplateColumns:"minmax(140px,.32fr) minmax(280px,1fr)",
            gap:"clamp(24px,7vw,80px)",
            alignItems:"start",
          }}>
            <div style={{
              fontFamily:"var(--font-mono)",fontSize:10,
              letterSpacing:".14em",textTransform:"uppercase",
              color:"#3A0B0E",paddingTop:6,
            }}>WHY IT MATTERS</div>
            <div>
              <h2 style={{
                fontFamily:"'Cormorant Garamond',Georgia,serif",
                fontWeight:500,
                fontSize:"clamp(48px,7vw,100px)",
                lineHeight:1.06,
                paddingBottom:6,
                letterSpacing:"-0.04em",
                margin:"0 0 28px",
                color:"var(--brand-maroon-dark)",
              }}>
                <span style={{display:"block",paddingBottom:"0.06em"}}>
                  <span className="jreveal" style={{display:"block"}}>
                    Not just how it <span style={{color:"#3A0B0E",fontStyle:"italic"}}>looked.</span>
                  </span>
                </span>
                <span style={{display:"block",paddingBottom:"0.06em"}}>
                  <span className="jreveal" style={{display:"block"}}>
                    How it <em style={{color:"#3A0B0E"}}>felt.</em>
                  </span>
                </span>
              </h2>
              <p className="jreveal" style={{
                maxWidth:700,color:"#3A0B0E",
                fontSize:15,lineHeight:1.9,margin:0,opacity:0.85,
              }}>
                Months or even years later, you can go back to those stories and relive
                the wedding exactly as it felt, not just how it looked. That thought
                became the foundation of Shaadi Pitara.
              </p>
            </div>
          </div>
        </div>

        {/* ═══════════════════════════════════
            PART 7 — ENDING  (emotional payoff)
           ═══════════════════════════════════ */}
        <div style={{
          backgroundColor: "#3A0B0E",
          backgroundImage: "url(/seamless-texture.webp)",
          backgroundRepeat: "repeat",
          backgroundSize: "600px 600px",
          backgroundPosition: "0 0",
          color:"var(--brand-cream)",
          padding:"clamp(80px,12vw,180px) clamp(16px,4vw,48px)",
          position:"relative",overflow:"hidden",
        }}>


          <div style={{
            maxWidth: 1180, margin: "0 auto", width: "100%",
            display: "grid",
            gridTemplateColumns: "minmax(320px, 1.35fr) minmax(250px, 1fr)",
            gap: "clamp(32px, 6vw, 80px)",
            alignItems: "center",
            position: "relative", zIndex: 2,
          }}>
            {/* Left headline */}
            <h2 style={{
              fontFamily: "'Cormorant Garamond', Georgia, serif",
              fontWeight: 500,
              fontSize: "clamp(46px, 7vw, 105px)",
              lineHeight: 1.06,
              paddingBottom: 6,
              letterSpacing: "-0.045em",
              margin: 0,
              color: "var(--brand-cream)",
            }}>
              <span style={{ display: "block", paddingBottom: "0.06em" }}>
                <span className="jreveal" style={{ display: "block" }}>
                  A love for capturing moments
                </span>
              </span>
              <span style={{ display: "block", paddingBottom: "0.06em" }}>
                <span className="jreveal" style={{ display: "block" }}>
                  became{" "}
                  <span style={{ color: "var(--brand-gold)", fontStyle: "italic" }}>Shaadi Pitara.</span>
                </span>
              </span>
            </h2>

            {/* Right — image and signature underneath it */}
            <div style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: 16,
            }}>
              <div
                className="dev-card-float"
                style={{
                  position: "relative",
                  width: "clamp(200px, 20vw, 270px)",
                  height: "clamp(260px, 26vw, 350px)",
                  flexShrink: 0,
                  transform: "rotate(0.6deg)",
                  transition: "transform 0.3s ease, box-shadow 0.3s ease",
                }}
              >
                <img
                  src="/devimg.webp"
                  alt="Devarsh Jain - Jain wedding content creator"
                  width={540}
                  height={700}
                  loading="lazy"
                  decoding="async"
                  style={{
                    position: "absolute",
                    inset: 0,
                    width: "100%",
                    height: "100%",
                    objectFit: "cover",
                    display: "block",
                    borderRadius: 12,
                    boxShadow: "0 16px 36px rgba(0,0,0,0.38)",
                  }}
                />
                {/* Floating note 1 */}
                <div
                  ref={note1Ref}
                  className="floating-note-1"
                  style={{
                    position: "absolute",
                    right: "-10px",
                    top: "12px",
                    padding: "10px 14px",
                    background: "var(--brand-cream)",
                    color: "var(--brand-maroon-dark)",
                    boxShadow: "0 8px 24px rgba(0,0,0,0.22)",
                    fontFamily: "'Cormorant Garamond', Georgia, serif",
                    fontSize: 17,
                    lineHeight: 1.2,
                    fontWeight: 500,
                    whiteSpace: "nowrap",
                    zIndex: 10,
                    borderRadius: 4,
                  }}
                >
                  "I loved doing it."
                </div>
                {/* Floating note 2 */}
                <div
                  ref={note2Ref}
                  className="floating-note-2"
                  style={{
                    position: "absolute",
                    left: "-10px",
                    bottom: "12px",
                    padding: "8px 14px",
                    background: "var(--brand-cream)",
                    color: "var(--brand-maroon-dark)",
                    boxShadow: "0 8px 24px rgba(0,0,0,0.22)",
                    fontFamily: "'Cormorant Garamond', Georgia, serif",
                    fontSize: 15,
                    fontWeight: 500,
                    whiteSpace: "nowrap",
                    zIndex: 10,
                    borderRadius: 4,
                  }}
                >
                  fun → passion
                </div>
              </div>

              {/* Text underneath image */}
              <div style={{ width: "clamp(200px, 20vw, 270px)", textAlign: "left" }}>
                <p className="jreveal" style={{
                  color: "#d1afa4",
                  fontSize: 14.5,
                  lineHeight: 1.75,
                  margin: "0 0 12px",
                }}>
                  A space where every wedding gets to tell its own story, in its own way.
                </p>
                <div className="jreveal" style={{
                  fontFamily: "'Cormorant Garamond', Georgia, serif",
                  fontSize: "clamp(28px, 3.2vw, 38px)",
                  fontWeight: 500,
                  color: "var(--brand-cream)",
                  lineHeight: 1.15,
                }}>I&apos;m Devarsh Jain.</div>
              </div>
            </div>
          </div>

          {/* Footer line */}
          <div style={{
            position:"relative",zIndex:2,
            marginTop:"clamp(60px,9vw,120px)",
            paddingTop:22,
            borderTop:"1px solid rgba(255,246,231,0.12)",
            display:"flex",justifyContent:"space-between",
            fontFamily:"var(--font-mono)",fontSize:10,
            letterSpacing:".18em",textTransform:"uppercase",
            color:"#b99186",
          }}>
            <span>EVERY WEDDING HAS A STORY.</span>
            <span>SHAADI PITARA · WEDDING SOCIAL MEDIA</span>
          </div>
        </div>

        {/* ─── Styles ─── */}
        <style dangerouslySetInnerHTML={{ __html: `
          @keyframes floatNote1 {
            0%, 100% {
              transform: translateY(0px) rotate(3.5deg);
            }
            50% {
              transform: translateY(-9px) rotate(3.5deg);
            }
          }
          @keyframes floatNote2 {
            0%, 100% {
              transform: translateY(0px) rotate(-3.5deg);
            }
            50% {
              transform: translateY(9px) rotate(-3.5deg);
            }
          }
          @keyframes floatDevCard {
            0%, 100% {
              transform: translateY(0px) rotate(0.6deg);
            }
            50% {
              transform: translateY(-6px) rotate(0.6deg);
            }
          }
          .dev-card-float {
            animation: floatDevCard 5.4s ease-in-out infinite;
            will-change: transform;
          }
          .floating-note-1 {
            animation: floatNote1 3.8s ease-in-out infinite;
            will-change: transform;
          }
          .floating-note-2 {
            animation: floatNote2 4.4s ease-in-out infinite;
            will-change: transform;
          }

          /* Story hero responsive */
          @media (max-width: 768px) {
            section.journey-section > div:first-child {
              grid-template-columns: 1fr !important;
              min-height: auto !important;
              padding-bottom: 0 !important;
            }
            section.journey-section > div:first-child > div:last-child {
              display: none !important;
            }
          }
          /* Journey head responsive */
          @media (max-width: 768px) {
            section.journey-section > div:nth-child(2) > div:first-child {
              display: block !important;
            }
            section.journey-section > div:nth-child(2) > div:first-child p {
              margin-top: 24px;
            }
          }
          /* Moments responsive */
          @media (max-width: 768px) {
            section#moments > div,
            section.journey-section > div:nth-child(3) > div {
              display: block !important;
            }
            section#moments > div > div:first-child,
            section.journey-section > div:nth-child(3) > div > div:first-child {
              position: static !important;
              margin-bottom: 40px;
            }
            section#moments > div > div:last-child > div:first-child,
            section.journey-section > div:nth-child(3) > div > div:last-child > div:first-child {
              grid-template-columns: 1fr !important;
            }
          }

          @media (max-width: 768px) {
            .desktop-story-section { display: none !important; }
            .mobile-story-section { display: block !important; }
          }
          @media (min-width: 769px) {
            .mobile-story-section { display: none !important; }
            .desktop-story-section { display: block !important; }
          }
        ` }} />
    </section>
    </div>

    <div className="mobile-story-section">
      <MobileMemoryStack />
    </div>
    </div>

    {/* Clean control-free video modal with relatable wedding lines underneath on card click */}
    {mounted && activeMomentModal && typeof document !== "undefined" &&
      createPortal(
        <div
          onClick={closeMomentModal}
          role="dialog"
          aria-modal="true"
          aria-label={activeMomentModal.label}
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 999999,
            background: "rgba(15, 3, 5, 0.84)",
            backdropFilter: "blur(14px)",
            WebkitBackdropFilter: "blur(14px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "16px",
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              position: "relative",
              width: "100%",
              maxWidth: 400,
              backgroundColor: "#260508",
              backgroundImage: "url(/seamless-texture.webp)",
              backgroundRepeat: "repeat",
              backgroundSize: "520px 520px",
              borderRadius: 20,
              border: "1.5px solid rgba(212,184,150,0.28)",
              boxShadow: "0 32px 84px rgba(0,0,0,0.88)",
              padding: "16px 18px 20px",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              maxHeight: "94svh",
              overflowY: "auto",
            }}
          >
            <button
              type="button"
              onClick={closeMomentModal}
              aria-label="Close story video"
              style={{
                position: "absolute",
                top: 12,
                right: 12,
                zIndex: 20,
                width: 32,
                height: 32,
                borderRadius: "50%",
                background: "rgba(15, 3, 5, 0.72)",
                border: "1px solid rgba(212,184,150,0.42)",
                color: "var(--brand-cream)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                cursor: "pointer",
              }}
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.3}>
                <path d="M18 6L6 18M6 6l12 12" />
              </svg>
            </button>

            {/* Pure control-free video (NO mute button, NO pause button, NO scrub bar) */}
            <div
              style={{
                width: "calc(min(60svh, 460px) * 9 / 16)",
                maxWidth: "100%",
                aspectRatio: "9 / 16",
                borderRadius: 14,
                overflow: "hidden",
                background: "#0A0203",
                border: "1px solid rgba(212,184,150,0.28)",
                boxShadow: "0 18px 46px rgba(0,0,0,0.7)",
                flexShrink: 0,
              }}
            >
              <video
                ref={modalVideoRef}
                key={activeMomentModal.key}
                src={activeMomentModal.videoUrl}
                poster={activeMomentModal.poster}
                autoPlay
                loop
                playsInline
                preload="auto"
                controls={false}
                controlsList="nodownload noplaybackrate"
                disablePictureInPicture
                onContextMenu={(e) => e.preventDefault()}
                style={{
                  width: "100%",
                  height: "100%",
                  objectFit: "cover",
                  display: "block",
                }}
              />
            </div>

            {/* Emotion title + relatable lines right underneath the video */}
            <div style={{ width: "100%", textAlign: "center", marginTop: 14 }}>
              <h3
                style={{
                  fontFamily: "'Bodoni Moda', 'Cormorant Garamond', Georgia, serif",
                  fontStyle: "italic",
                  fontWeight: 500,
                  fontSize: 24,
                  lineHeight: 1.15,
                  color: "var(--brand-cream)",
                  margin: "0 0 6px",
                }}
              >
                {activeMomentModal.label}
              </h3>
              <div
                style={{
                  width: 26,
                  height: 1.5,
                  background: "rgba(212,184,150,0.65)",
                  margin: "0 auto 10px",
                  borderRadius: 2,
                }}
              />
              <p
                style={{
                  fontFamily: "var(--font-body)",
                  fontSize: 13,
                  lineHeight: 1.6,
                  color: "rgba(246,229,203,0.92)",
                  margin: 0,
                }}
              >
                {activeMomentModal.relationLines}
              </p>
            </div>
          </div>
        </div>,
        document.body
      )}
    </>
  );
}
