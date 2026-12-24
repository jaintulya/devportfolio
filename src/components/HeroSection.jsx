"use client";

import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { buildDisjointColumns, getVisitHeroConfig } from "@/lib/heroWallSeed";
import { getReelById } from "@/lib/reelData";
import { lenisRef } from "@/components/SmoothScroll";
import ReelVideoModal from "./ReelVideoModal";
import "./HeroSection.css";

const HeroReelCard = memo(function HeroReelCard({
  reel,
  colIdx,
  dupIdx,
  cardIdx,
  isReverseCol,
  isMobile,
  onSelectReel,
}) {
  // Reverse columns start at translate3d(0, -50%, 0), so dupIdx === 1 holds Screen-1 visible cards
  const isInitialPriority = (isReverseCol ? dupIdx === 1 : dupIdx === 0) && cardIdx < (isMobile ? 5 : 4);
  const pressRef = useRef(null);

  // Capture exact card coords & pointer on pointerdown so moving marquee cards never drop a click
  const handlePointerDown = (e) => {
    if (e.button !== 0 && e.pointerType === "mouse") return;
    try { e.currentTarget.setPointerCapture(e.pointerId); } catch {}
    const rect = e.currentTarget.getBoundingClientRect();
    pressRef.current = {
      x: e.clientX,
      y: e.clientY,
      rect: { left: rect.left, top: rect.top, width: rect.width, height: rect.height },
    };
  };

  const handlePointerUp = (e) => {
    const start = pressRef.current;
    try { e.currentTarget.releasePointerCapture(e.pointerId); } catch {}
    if (!start) return;
    if (Math.hypot(e.clientX - start.x, e.clientY - start.y) > 10) {
      pressRef.current = null;
      return;
    }
    // Leave pressRef populated so the native `onClick` (which grants full iOS/Android/Chrome audio activation) uses the exact captured rect
    pressRef.current = { ...start, releasedAt: Date.now() };
  };

  // Native click event is required by Chrome/Safari to unlock unmuted video autoplay synchronously
  const handleClick = (e) => {
    const start = pressRef.current;
    pressRef.current = null;
    if (start && Date.now() - (start.releasedAt || 0) < 600) {
      onSelectReel?.(reel.code, start.rect);
      return;
    }
    const rect = e.currentTarget.getBoundingClientRect();
    onSelectReel?.(reel.code, { left: rect.left, top: rect.top, width: rect.width, height: rect.height });
  };

  return (
    <button
      type="button"
      className="sp-hero-reel"
      onPointerDown={handlePointerDown}
      onPointerUp={handlePointerUp}
      onPointerCancel={() => { pressRef.current = null; }}
      onClick={handleClick}
      tabIndex={dupIdx === 1 ? -1 : 0}
      aria-label={`Watch reel: ${reel.title}`}
      data-col={colIdx}
      style={{
        "--tone1": reel.tone1,
        "--tone2": reel.tone2,
      }}
    >
      <img
        src={`/thumbnails/${reel.code}.webp`}
        alt=""
        loading={isInitialPriority ? "eager" : "lazy"}
        decoding="async"
        fetchPriority={isInitialPriority ? "high" : "auto"}
        className="sp-hero-reel-img"
      />
    </button>
  );
});

export default function HeroSection({ active = true }) {
  const heroRef = useRef(null);
  const stageRef = useRef(null);
  const modalRef = useRef(null);

  const [wallMounted, setWallMounted] = useState(false);
  const [ready, setReady] = useState(false);
  const [tabHidden, setTabHidden] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [viewportMode, setViewportMode] = useState("desktop");
  const [wallSeed, setWallSeed] = useState(0);
  const [selectedState, setSelectedState] = useState(null);

  const selectedReel = selectedState?.reel || null;

  const handleSelectReel = useCallback((code, rect) => {
    const full = getReelById(code);
    if (full) {
      // Trigger unmuted playback synchronously inside the tap/click gesture (unlocks iOS & Android sound!)
      modalRef.current?.playWithSound(full.videoUrl, full.poster);
      setSelectedState({ reel: full, sourceRect: rect });
    }
  }, []);

  const handleCloseReel = useCallback(() => {
    modalRef.current?.stopVideo();
    setSelectedState(null);
  }, []);

  // Freeze page scroll & background marquee cleanly while a clicked Hero reel plays
  useEffect(() => {
    if (!selectedReel) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    try { lenisRef.current?.stop(); } catch {}
    return () => {
      document.body.style.overflow = prevOverflow;
      try { lenisRef.current?.start(); } catch {}
    };
  }, [selectedReel]);

  useEffect(() => {
    if (typeof window === "undefined") return;

    // Resolve visit seed and viewport mode once before mounting the decorative reel wall
    const visitCfg = getVisitHeroConfig();
    setWallSeed(visitCfg.wallSeed);

    const mq = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    if (mq?.matches) setReducedMotion(true);

    const updateMode = () => {
      const w = window.innerWidth;
      setViewportMode(w <= 760 ? "mobile" : w <= 1100 ? "tablet" : "desktop");
    };
    updateMode();
    setWallMounted(true);

    const onVisChange = () => setTabHidden(document.hidden);
    window.addEventListener("resize", updateMode, { passive: true });
    document.addEventListener("visibilitychange", onVisChange);

    let obs;
    let fallbackTimer;

    const syncPreloaderState = () => {
      const preActive = document.body.classList.contains("sp-preloader-active");
      const prePriming = document.body.classList.contains("sp-preloader-priming");
      const preExiting = document.body.classList.contains("sp-preloader-exiting");
      const loaded = document.documentElement.classList.contains("sp-loaded");

      if (!preActive || loaded || mq?.matches || prePriming || preExiting) {
        setReady(true);
      }
      return !preActive || Boolean(mq?.matches);
    };

    const onPreloaderDone = () => {
      setReady(true);
      obs?.disconnect();
      clearTimeout(fallbackTimer);
    };
    window.addEventListener("sp:preloader-done", onPreloaderDone);

    if (!syncPreloaderState()) {
      obs = new MutationObserver(() => {
        if (syncPreloaderState()) {
          obs?.disconnect();
          clearTimeout(fallbackTimer);
        }
      });
      obs.observe(document.body, { attributes: true, attributeFilter: ["class"] });
      obs.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
      fallbackTimer = setTimeout(onPreloaderDone, 4800);
    }

    return () => {
      window.removeEventListener("resize", updateMode);
      window.removeEventListener("sp:preloader-done", onPreloaderDone);
      document.removeEventListener("visibilitychange", onVisChange);
      obs?.disconnect();
      clearTimeout(fallbackTimer);
    };
  }, []);

  useEffect(() => {
    if (typeof window === "undefined" || reducedMotion || !active || selectedReel) return;
    if (!window.matchMedia?.("(pointer: fine)")?.matches) return;

    const hero = heroRef.current;
    const stage = stageRef.current;
    if (!hero || !stage) return;

    let raf = 0;
    const onMove = (e) => {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        const nx = e.clientX / window.innerWidth - 0.5;
        const ny = e.clientY / window.innerHeight - 0.5;
        stage.style.transform = `translate3d(${nx * -9}px, ${ny * -7}px, 0)`;
        raf = 0;
      });
    };
    const onLeave = () => {
      stage.style.transform = "translate3d(0, 0, 0)";
    };

    hero.addEventListener("pointermove", onMove, { passive: true });
    hero.addEventListener("pointerleave", onLeave, { passive: true });
    return () => {
      if (raf) cancelAnimationFrame(raf);
      hero.removeEventListener("pointermove", onMove);
      hero.removeEventListener("pointerleave", onLeave);
    };
  }, [active, reducedMotion, selectedReel]);

  const isMobile = viewportMode === "mobile";
  const columnCount = viewportMode === "mobile" ? 6 : viewportMode === "tablet" ? 7 : 8;

  const columnsData = useMemo(
    () => (wallMounted ? buildDisjointColumns(columnCount, isMobile, wallSeed) : []),
    [wallMounted, columnCount, isMobile, wallSeed]
  );

  return (
    <section
      id="hero"
      ref={heroRef}
      aria-label="Hero Introduction"
      className={`sp-hero ${ready ? "sp-hero-ready" : ""} ${!active || tabHidden || selectedReel ? "sp-hero-paused" : ""}`}
    >
      {/* ShaadiPitara maroon texture surface */}
      <div className="sp-hero-texture" aria-hidden="true" />

      {/* Full-bleed vertical tilted thumbnail columns (click any reel to watch in HD) */}
      <div className="sp-hero-stage" ref={stageRef}>
        <div className="sp-hero-wall">
          {columnsData.map(({ cIdx, duration, direction, cards }) => (
            <div key={cIdx} className="sp-hero-column">
              <div
                className="sp-hero-track"
                style={{
                  "--duration": duration,
                  "--direction": direction,
                }}
              >
                {[0, 1].map((dupIdx) => (
                  <div key={dupIdx} className="sp-hero-set">
                    {cards.map(({ reel, cardIdx }) => (
                      <HeroReelCard
                        key={`${cIdx}-${dupIdx}-${cardIdx}`}
                        reel={reel}
                        colIdx={cIdx}
                        dupIdx={dupIdx}
                        cardIdx={cardIdx}
                        isReverseCol={direction === "reverse"}
                        isMobile={isMobile}
                        onSelectReel={handleSelectReel}
                      />
                    ))}
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="sp-hero-edge-fade" aria-hidden="true" />

      {/* Editorial typography sits cleanly above with pointer-events: none so reels underneath stay clickable */}
      <div className="sp-hero-copy">
        <p className="sp-hero-eyebrow">
          <span className="sp-hero-eyebrow-every">Every</span>
          <span className="sp-hero-eyebrow-rest">wedding has a</span>
        </p>
        <h1 className="sp-hero-headline">
          <span className="sp-hero-story-line">
            <span>story.</span>
          </span>
        </h1>
        <p className="sp-hero-manifesto">We don&apos;t just film weddings.</p>
        <p className="sp-hero-closing">
          <span className="sp-hero-we-tell">We tell</span>
          <span className="sp-hero-yours-wrap">
            <span className="sp-hero-yours">yours.</span>
            <svg className="sp-hero-flourish" viewBox="0 0 260 20" aria-hidden="true">
              <path
                pathLength="1"
                vectorEffect="non-scaling-stroke"
                d="M2 13C45 4 70 5 102 11C130 16 151 17 169 8C181 2 193 2 202 8C213 17 227 16 258 3"
              />
            </svg>
          </span>
        </p>
      </div>

      <ReelVideoModal
        ref={modalRef}
        isOpen={Boolean(selectedReel)}
        reel={selectedReel}
        sourceRect={selectedState?.sourceRect || null}
        isMobile={isMobile}
        minimalOnly
        showCaption
        keepAliveVideo
        alwaysUnmutedOnOpen
        onClose={handleCloseReel}
      />
    </section>
  );
}
