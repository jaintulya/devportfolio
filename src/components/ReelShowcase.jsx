"use client";
import { useRef, useEffect, useLayoutEffect, useState, useCallback } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Link from "next/link";
import {
  reelCategories,
  ROTATION_ANCHOR_MS,
  getHomepageFeaturedReels,
  getWorksEpoch,
  getHomepageEpoch,
} from "@/lib/reelData";
import { lenisRef } from "@/components/SmoothScroll";
import { expandCardToModal } from "@/lib/expandCardAnimation";
import FilmBendStrip from "./FilmBendStrip";
import ReelVideoModal from "./ReelVideoModal";

gsap.registerPlugin(ScrollTrigger);

const useIsomorphicLayoutEffect = typeof window !== "undefined" ? useLayoutEffect : useEffect;

// Deterministic initial SSR slice (Epoch 0); updated on client mount for 7-day / 15-day time rotation
const INITIAL_FEATURED_REELS = getHomepageFeaturedReels(ROTATION_ANCHOR_MS, 0, 0);


// ── Custom Coverflow for Desktop ─────────────────────────────────────────────
function ReelCoverflow({ reels, onOpen, getCatLabel }) {
  const count = reels.length;
  const containerRef = useRef(null);
  const frameRef = useRef(null);
  const cardRefs = useRef([]);
  const posRef = useRef(0);
  const targetRef = useRef(0);
  const widthRef = useRef(0);
  const rafRef = useRef(null);
  const dragRef = useRef(null);
  const [selected, setSelected] = useState(0);

  const indexAt = useCallback(
    (pos) => ((Math.round(pos) % count) + count) % count,
    [count],
  );

  const getFallbackWidth = useCallback(() => {
    const firstCard = cardRefs.current[0];
    if (firstCard && firstCard.offsetWidth > 0) return firstCard.offsetWidth;
    if (typeof window !== "undefined") {
      return Math.min(280, Math.max(180, window.innerWidth * 0.22));
    }
    return 240;
  }, []);

  const paint = useCallback(() => {
    if (!count) return;
    const width = widthRef.current || getFallbackWidth();
    if (!width) return;
    widthRef.current = width;
    const pitch = width * 1.08;
    const pos = posRef.current;
    cardRefs.current.forEach((card, index) => {
      if (!card) return;
      let offset = index - pos;
      offset = ((offset % count) + count) % count;
      if (offset > count / 2) offset -= count;
      const distance = Math.abs(offset);
      const ramp = Math.pow(distance, 0.56);
      const tilt = Math.min(44 * ramp, 82) * Math.sign(offset);
      const zPos = 80 - 0.5 * width * ramp;

      card.style.transform =
        `translateX(calc(-50% + ${offset * pitch}px)) translateZ(${zPos}px) rotateY(${-tilt}deg)`;
      const edge = Math.min(1, Math.max(0, count / 2 - distance));
      card.style.opacity = String(edge > 0 ? 1 : 0);
      card.style.zIndex = String(100 - Math.round(distance));
      card.style.boxShadow = Math.round(distance) === 0
        ? "0 0 0 1.5px rgba(212,184,150,0.45), 0 20px 50px rgba(0,0,0,0.6)"
        : "none";
    });
  }, [count, getFallbackWidth]);

  const settle = useCallback((target) => {
    if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    targetRef.current = target;
    setSelected(indexAt(target));
    const step = () => {
      const remaining = target - posRef.current;
      if (Math.abs(remaining) < 0.0004) {
        posRef.current = target;
        paint();
        rafRef.current = null;
        return;
      }
      posRef.current += remaining * 0.16;
      paint();
      rafRef.current = requestAnimationFrame(step);
    };
    rafRef.current = requestAnimationFrame(step);
  }, [indexAt, paint]);

  const nudge = useCallback((by) => settle(Math.round(targetRef.current) + by), [settle]);

  const onPointerDown = (e) => {
    if (rafRef.current !== null) { cancelAnimationFrame(rafRef.current); rafRef.current = null; }
    targetRef.current = posRef.current;
    dragRef.current = {
      id: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      x: e.clientX,
      pos: posRef.current,
      v: 0,
      t: performance.now(),
      isDragging: false,
    };
  };
  const onPointerMove = (e) => {
    const drag = dragRef.current;
    if (!drag || drag.id !== e.pointerId) return;
    const dx = e.clientX - drag.startX;
    const dy = e.clientY - drag.startY;

    if (!drag.isDragging) {
      if (Math.abs(dx) > 6 || Math.abs(dy) > 6) {
        drag.isDragging = true;
        try { e.currentTarget.setPointerCapture(e.pointerId); } catch {}
      } else {
        return;
      }
    }

    const pitch = widthRef.current * 1.08;
    if (!pitch) return;
    const now = performance.now();
    const prev = posRef.current;
    posRef.current = drag.pos - (e.clientX - drag.startX) / pitch;
    drag.v = ((posRef.current - prev) / Math.max(now - drag.t, 1)) * 1000;
    drag.t = now;
    setSelected(indexAt(posRef.current));
    paint();
  };
  const endDrag = (e) => {
    const drag = dragRef.current;
    if (!drag || drag.id !== e.pointerId) return;
    if (drag.isDragging) {
      try { e.currentTarget.releasePointerCapture(e.pointerId); } catch {}
      const carried = Math.max(-2, Math.min(2, drag.v * 0.18));
      settle(Math.round(posRef.current + carried));
    }
    dragRef.current = null;
  };

  useIsomorphicLayoutEffect(() => {
    cardRefs.current.length = reels.length;
    const frame = frameRef.current;
    if (!frame) return;
    const measure = () => {
      const card = cardRefs.current[0];
      const measured = card?.offsetWidth || getFallbackWidth();
      if (measured > 0) widthRef.current = measured;
      paint();
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(frame);
    if (cardRefs.current[0]) observer.observe(cardRefs.current[0]);
    return () => observer.disconnect();
  }, [paint, reels, getFallbackWidth]);

  useEffect(() => () => { if (rafRef.current !== null) cancelAnimationFrame(rafRef.current); }, []);

  // ScrollTrigger scrub removed — coverflow only moves via pointer drag

  return (
    <div ref={containerRef} style={{ width: "100%", userSelect: "none" }}>
      <style>{`
        .coverflow-card {
          transform: translateX(calc(-50% + var(--cf-init-x, 0%))) translateZ(var(--cf-init-z, 0px)) rotateY(var(--cf-init-ry, 0deg));
          opacity: var(--cf-init-op, 1);
          z-index: var(--cf-init-zi, 1);
        }
        .coverflow-card:hover .cf-play-btn { transform: translate(-50%,-50%) scale(1.1) !important; border-color: rgba(212,184,150,0.95) !important; }
      `}</style>
      {/* Coverflow track */}
      <div
        ref={frameRef}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onKeyDown={(e) => {
          if (e.key === "ArrowLeft") { e.preventDefault(); nudge(-1); }
          if (e.key === "ArrowRight") { e.preventDefault(); nudge(1); }
        }}
        tabIndex={0}
        style={{
          overflow: "visible",
          padding: "40px 0 32px",
          cursor: "grab",
          outline: "none",
          perspective: "1200px",
          touchAction: "pan-y",
        }}
      >
        <div
          style={{
            position: "relative",
            height: "clamp(300px, 38vw, 480px)",
            transformStyle: "preserve-3d",
          }}
        >
          {reels.map((reel, index) => {
            let initOffset = index;
            if (count > 0 && initOffset > count / 2) initOffset -= count;
            const initDist = Math.abs(initOffset);
            const initRamp = Math.pow(initDist, 0.56);
            const initTilt = Math.min(44 * initRamp, 82) * Math.sign(initOffset);
            const initZ = 80 - 120 * initRamp;
            const initEdge = Math.min(1, Math.max(0, count / 2 - initDist));
            return (
            <div
              key={reel.id}
              ref={(node) => { cardRefs.current[index] = node; }}
              className="coverflow-card"
              role="button"
              tabIndex={0}
              aria-label={`Play ${reel.title}`}
              onClick={(e) => {
                if (dragRef.current?.isDragging) return;
                onOpen(e.currentTarget, reel, index);
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  onOpen(e.currentTarget, reel, index);
                }
              }}
              style={{
                position: "absolute",
                left: "50%",
                top: 0,
                width: "clamp(180px, 22vw, 280px)",
                aspectRatio: "9/16",
                borderRadius: 14,
                overflow: "hidden",
                cursor: "pointer",
                background: "#1a0408",
                willChange: "transform",
                transition: "box-shadow 0.4s ease",
                "--cf-init-x": `${initOffset * 108}%`,
                "--cf-init-z": `${initZ}px`,
                "--cf-init-ry": `${-initTilt}deg`,
                "--cf-init-op": String(initEdge > 0 ? 1 : 0),
                "--cf-init-zi": String(100 - Math.round(initDist)),
              }}
            >
              <img
                src={reel.poster}
                alt={`${reel.title} — ${reel.couple || 'Wedding'} reel by Shaadi Pitara`}
                draggable={false}
                loading={index === 0 ? "eager" : "lazy"}
                decoding="async"
                style={{
                  width: "100%",
                  height: "100%",
                  objectFit: "cover",
                  display: "block",
                  pointerEvents: "none",
                  transition: "transform 0.4s ease",
                }}
              />
              {/* Play icon (decorative, card container handles accessible pointer & keyboard click reliably) */}
              <div
                aria-hidden="true"
                className="cf-play-btn"
                style={{
                  position: "absolute", top: "50%", left: "50%",
                  transform: "translate(-50%,-50%)",
                  width: 52, height: 52, borderRadius: "50%",
                  background: "rgba(10,2,3,0.78)",
                  border: "1.5px solid rgba(212,184,150,0.7)",
                  display: "flex", alignItems: "center", justifyContent: "center",
                  pointerEvents: "none", zIndex: 5,
                  transition: "transform 0.3s ease, border-color 0.3s ease",
                }}
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="var(--brand-cream)" style={{ marginLeft: 2 }}><polygon points="6 3 20 12 6 21 6 3" /></svg>
              </div>
              {/* Dark protective gradient for crystal-clear readability */}
              <div
                aria-hidden="true"
                style={{
                  position: "absolute",
                  inset: 0,
                  zIndex: 3,
                  pointerEvents: "none",
                  background:
                    "linear-gradient(to top, rgba(14, 2, 4, 0.96) 0%, rgba(14, 2, 4, 0.75) 28%, rgba(14, 2, 4, 0.25) 55%, transparent 75%)",
                }}
              />

              {/* Bottom info — clean luxury typography on elevated Z-depth */}
              <div
                style={{
                  position: "absolute",
                  bottom: 0,
                  left: 0,
                  right: 0,
                  padding: "0 16px 14px",
                  pointerEvents: "none",
                  zIndex: 4,
                }}
              >
                <div
                  style={{
                    fontFamily: "'Playfair Display', Georgia, serif",
                    fontSize: "clamp(14px, 1.5vw, 18px)",
                    fontStyle: "italic",
                    fontWeight: 500,
                    color: "#F6E5CB",
                    lineHeight: 1.25,
                    marginBottom: 5,
                    whiteSpace: "nowrap",
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                    textShadow: "0 2px 8px rgba(0,0,0,0.9)",
                  }}
                >
                  {reel.title}
                </div>
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                  }}
                >
                  {/* Clean radiant golden category without box */}
                  <span
                    style={{
                      fontFamily: "var(--font-mono)",
                      fontSize: 9.5,
                      letterSpacing: "0.22em",
                      textTransform: "uppercase",
                      color: "#F5C87A",
                      fontWeight: 600,
                      textShadow: "0 1px 4px rgba(0,0,0,0.85)",
                    }}
                  >
                    {getCatLabel(reel.category)}
                  </span>
                </div>
              </div>
            </div>
            );
          })}
        </div>
      </div>

      {/* Navigation */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 20, marginTop: 12 }}>
        <button
          onClick={() => nudge(-1)}
          aria-label="Previous reel"
          style={{
            width: 42, height: 42, borderRadius: "50%",
            background: "rgba(212,184,150,0.07)",
            border: "1px solid rgba(212,184,150,0.2)",
            color: "var(--brand-cream)", cursor: "pointer",
            display: "flex", alignItems: "center", justifyContent: "center",
            transition: "all 0.25s ease",
          }}
          onMouseEnter={(e) => { e.currentTarget.style.background = "rgba(212,184,150,0.18)"; }}
          onMouseLeave={(e) => { e.currentTarget.style.background = "rgba(212,184,150,0.07)"; }}
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}><path d="M19 12H5M12 19l-7-7 7-7" /></svg>
        </button>

        {/* Pagination Dots between arrows */}
        <div style={{ display: "flex", alignItems: "center", gap: 8, padding: "0 4px" }}>
          {reels.map((_, i) => {
            const isActive = i === selected;
            return (
              <button
                key={i}
                type="button"
                onClick={() => settle(i + Math.round((targetRef.current - i) / count) * count)}
                aria-label={`Go to reel ${i + 1}`}
                style={{
                  width: isActive ? 22 : 6,
                  height: 6,
                  borderRadius: 3,
                  background: isActive ? "var(--brand-gold)" : "rgba(212,184,150,0.25)",
                  border: "none",
                  padding: 0,
                  cursor: "pointer",
                  transition: "all 0.35s cubic-bezier(0.23, 1, 0.32, 1)",
                }}
              />
            );
          })}
        </div>

        <button
          onClick={() => nudge(1)}
          aria-label="Next reel"
          style={{
            width: 42, height: 42, borderRadius: "50%",
            background: "rgba(212,184,150,0.07)",
            border: "1px solid rgba(212,184,150,0.2)",
            color: "var(--brand-cream)", cursor: "pointer",
            display: "flex", alignItems: "center", justifyContent: "center",
            transition: "all 0.25s ease",
          }}
          onMouseEnter={(e) => { e.currentTarget.style.background = "rgba(212,184,150,0.18)"; }}
          onMouseLeave={(e) => { e.currentTarget.style.background = "rgba(212,184,150,0.07)"; }}
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}><path d="M5 12h14M12 5l7 7-7 7" /></svg>
        </button>
      </div>
    </div>
  );
}
// ─────────────────────────────────────────────────────────────────────────────

export default function ReelShowcase() {
  const secRef = useRef(null);
  const headRef = useRef(null);
  const [isMobile, setIsMobile] = useState(false);
  const [activeReel, setActiveReel] = useState(null);
  const [activeReelIndex, setActiveReelIndex] = useState(0);
  const [modalOpen, setModalOpen] = useState(false);
  const [featuredReels, setFeaturedReels] = useState(INITIAL_FEATURED_REELS);
  const allReels = featuredReels;

  useIsomorphicLayoutEffect(() => {
    setFeaturedReels(
      getHomepageFeaturedReels(Date.now(), getWorksEpoch(), getHomepageEpoch())
    );
    const check = () => setIsMobile(window.innerWidth < 768);
    check();
    window.addEventListener("resize", check);
    return () => window.removeEventListener("resize", check);
  }, []);

  useEffect(() => {
    const raf = requestAnimationFrame(() => ScrollTrigger.refresh());
    return () => cancelAnimationFrame(raf);
  }, [isMobile]);

  const getCatLabel = useCallback((catId) => {
    const found = reelCategories.find((c) => c.id === catId);
    return found ? found.label : catId;
  }, []);

  const isExpandingRef = useRef(false);

  const openModal = useCallback((reel, idx) => {
    setActiveReelIndex(idx ?? allReels.findIndex((r) => r.id === reel.id));
    setActiveReel(reel);
    setModalOpen(true);
    document.documentElement.style.overflow = "hidden";
    document.body.style.overflow = "hidden";
    document.body.style.touchAction = "none";
    document.body.classList.add("hide-navbar");
    if (typeof window !== "undefined") window.__lenis?.stop();
    lenisRef.current?.stop();
  }, [allReels]);

  const expandCardAndOpenModal = useCallback(
    (cardElement, reel, idx) => {
      let card = cardElement;
      let r = reel;
      let i = idx;
      if (card && card.id && !card.nodeType) {
        r = card;
        i = reel;
        card = null;
      }

      if (!r) return;
      const realIndex = i ?? allReels.findIndex((item) => item.id === r.id);
      if (!card || isExpandingRef.current) {
        openModal(r, realIndex);
        return;
      }

      isExpandingRef.current = true;
      expandCardToModal({
        cardElement: card,
        reel: r,
        reels: allReels,
        index: realIndex,
        totalCount: allReels.length,
        categoryLabel: getCatLabel(r.category),
        onComplete: () => {
          isExpandingRef.current = false;
          openModal(r, realIndex);
        },
      });
    },
    [allReels, openModal, getCatLabel]
  );

  const navigateModal = useCallback((dir) => {
    const next = (activeReelIndex + dir + allReels.length) % allReels.length;
    setActiveReelIndex(next);
    setActiveReel(allReels[next]);
  }, [activeReelIndex, allReels]);

  const selectModalIndex = useCallback((idx) => {
    if (idx < 0 || idx >= allReels.length) return;
    setActiveReelIndex(idx);
    setActiveReel(allReels[idx]);
  }, [allReels]);

  const closeModal = useCallback(() => {
    setModalOpen(false);
    setActiveReel(null);
    document.documentElement.style.overflow = "";
    document.body.style.overflow = "";
    document.body.style.touchAction = "";
    document.body.classList.remove("hide-navbar");
    if (typeof window !== "undefined") window.__lenis?.start();
    lenisRef.current?.start();
  }, []);

  useEffect(() => {
    return () => {
      document.documentElement.style.overflow = "";
      document.body.style.overflow = "";
      document.body.style.touchAction = "";
      document.body.classList.remove("hide-navbar");
      if (typeof window !== "undefined") window.__lenis?.start();
      lenisRef.current?.start();
    };
  }, []);

  useEffect(() => {
    if (!modalOpen) return;
    const onKey = (e) => {
      if (e.key === "Escape") closeModal();
      if (e.key === "ArrowLeft") navigateModal(-1);
      if (e.key === "ArrowRight") navigateModal(1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [modalOpen, closeModal, navigateModal]);

  // Entrance animation
  useEffect(() => {
    const ctx = gsap.context(() => {
      if (headRef.current) {
        gsap.from(headRef.current.children, {
          y: 24, opacity: 0, duration: 0.9, ease: "power3.out",
          stagger: 0.12,
          scrollTrigger: { trigger: headRef.current, start: "top 85%" },
        });
      }
    }, secRef);
    return () => ctx.revert();
  }, []);

  return (
    <section
      id="reels"
      ref={secRef}
      className="work-section"
      aria-label="Our Work"
      style={{
        position: "relative",
        overflow: "hidden",
        padding: "clamp(80px, 10vw, 140px) clamp(16px, 4vw, 48px)",
        scrollMarginTop: 0,
      }}
    >
      {/* Section header */}
      <div
        ref={headRef}
        style={{
          maxWidth: 1100,
          margin: "0 auto",
          textAlign: "center",
          position: "relative",
          zIndex: 10,
          marginBottom: "clamp(32px, 4vw, 48px)",
        }}
      >
        <h2 className="c-heading" style={{ margin: "14px 0 12px" }}>
          Selected <i>Works</i>
        </h2>
        <p style={{
          fontFamily: "var(--font-body)",
          fontSize: "clamp(14px, 1.3vw, 16px)",
          color: "rgba(247,230,204,0.5)",
          lineHeight: 1.75, maxWidth: 480,
          margin: "14px auto 0", fontWeight: 300,
        }}>
          Every reel is a love story, a celebration, a memory frozen in motion.
        </p>
      </div>

      {/* ── Carousel / Strip ── */}
      <div style={{ maxWidth: 1100, margin: "0 auto", position: "relative", zIndex: 10, marginBottom: "clamp(24px, 3vw, 36px)" }}>
        {isMobile ? (
          <FilmBendStrip
            reels={allReels}
            onOpen={(reel, cardEl) =>
              expandCardAndOpenModal(
                cardEl,
                reel,
                allReels.findIndex((r) => r.id === reel.id)
              )
            }
            isMobile={true}
            onSeeMore="/works"
          />
        ) : (
          <>
            <ReelCoverflow reels={allReels} onOpen={expandCardAndOpenModal} getCatLabel={getCatLabel} />
            {/* Desktop drag / swipe hint */}
            <div style={{
              display: "flex", alignItems: "center", justifyContent: "center",
              gap: 10, marginTop: 12, opacity: 0.45,
            }}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--brand-cream)" strokeWidth={1.5}><path d="M19 12H5M12 5l-7 7 7 7" /></svg>
              <span style={{
                fontFamily: "var(--font-mono)", fontSize: 9,
                letterSpacing: "0.25em", textTransform: "uppercase",
                color: "var(--brand-cream)",
              }}>
                Swipe to explore
              </span>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--brand-cream)" strokeWidth={1.5}><path d="M5 12h14M12 5l7 7-7 7" /></svg>
            </div>
          </>
        )}
      </div>

      {/* See More */}
      {!isMobile && (
        <div style={{ textAlign: "center", marginTop: 24, zIndex: 10, position: "relative" }}>
          <Link
            href="/works"
            style={{
              display: "inline-flex", alignItems: "center", gap: 10,
              padding: "14px 32px", background: "transparent",
              color: "var(--brand-cream)", fontFamily: "var(--font-body)",
              fontSize: 10, fontWeight: 600, letterSpacing: "0.2em",
              textTransform: "uppercase", border: "1px solid rgba(212,184,150,0.25)",
              textDecoration: "none", cursor: "pointer", borderRadius: 0,
              transition: "all 0.35s ease",
            }}
            onMouseEnter={(e) => { e.currentTarget.style.borderColor = "rgba(212,184,150,0.55)"; e.currentTarget.style.background = "rgba(212,184,150,0.06)"; }}
            onMouseLeave={(e) => { e.currentTarget.style.borderColor = "rgba(212,184,150,0.25)"; e.currentTarget.style.background = "transparent"; }}
            aria-label="Explore all wedding reels and films"
          >
            SEE MORE &rarr;
          </Link>
        </div>
      )}

      <ReelVideoModal
        isOpen={modalOpen}
        reel={activeReel}
        reelsList={allReels}
        activeIndex={activeReelIndex}
        categoryLabel={activeReel ? getCatLabel(activeReel.category) : ""}
        isMobile={isMobile}
        onClose={closeModal}
        onNavigate={navigateModal}
        onSelectIndex={selectModalIndex}
      />
    </section>
  );
}
