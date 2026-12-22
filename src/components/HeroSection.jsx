"use client";

import { memo, useEffect, useMemo, useRef, useState } from "react";
import {
  HERO_COL_CAPS,
  HERO_MED_CAPS,
  HERO_SLOW_CAPS,
  buildDisjointColumns,
  getVisitHeroConfig,
} from "@/lib/heroWallSeed";
import { getQualityTier } from "@/lib/quality";
import "./HeroSection.css";

const HeroReelCard = memo(function HeroReelCard({
  reel,
  slotId,
  colIdx,
  dupIdx,
  cardIdx,
  isReverseCol,
  isMobile,
  active,
  ready,
  videosEnabled,
  tabHidden,
  reducedMotion,
  registerCard,
  registerScrollCtrl,
}) {
  const cardRef = useRef(null);
  const videoRef = useRef(null);
  const lastWakeAtRef = useRef(0);
  const wasActiveRef = useRef(false);
  const scrollPausedRef = useRef(false);
  const [hasSlot, setHasSlot] = useState(false);
  const [streamReady, setStreamReady] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);

  // Record wake timestamp in this card BEFORE downstream slot effects read it
  useEffect(() => {
    const isNowActive = Boolean(active && ready && videosEnabled && !tabHidden);
    if (isNowActive && !wasActiveRef.current) {
      lastWakeAtRef.current = Date.now();
    }
    wasActiveRef.current = isNowActive;
  }, [active, ready, videosEnabled, tabHidden]);

  // Direct DOM scroll-pause controller (zero React re-renders during page scrolling)
  useEffect(() => {
    return registerScrollCtrl((isScrolling) => {
      scrollPausedRef.current = isScrolling;
      const vid = videoRef.current;
      if (!vid) return;
      if (isScrolling) {
        if (!vid.paused) try { vid.pause(); } catch {}
      } else if (active && !tabHidden && videosEnabled) {
        vid.muted = true;
        vid.defaultMuted = true;
        const p = vid.play();
        if (p && typeof p.catch === "function") p.catch(() => {});
      }
    });
  }, [active, tabHidden, videosEnabled, registerScrollCtrl]);

  // Register card with single shared IntersectionObserver + zone-priority scheduler
  useEffect(() => {
    if (reducedMotion) return;
    const node = cardRef.current;
    if (!node) return;
    return registerCard({
      node,
      slotId,
      colIdx,
      isReverseCol,
      onGrant: (granted) => {
        setHasSlot(granted);
        if (!granted) {
          setStreamReady(false);
          setIsPlaying(false);
        }
      },
    });
  }, [reducedMotion, registerCard, slotId, colIdx, isReverseCol]);

  // Pause instantaneously when Hero leaves view
  useEffect(() => {
    if (active && !tabHidden) return;
    const vid = videoRef.current;
    if (vid && !vid.paused) {
      try { vid.pause(); } catch {}
    }
  }, [active, tabHidden]);

  // Brief stagger only during initial curtain wake-up; 0ms handoff mid-scroll so entering reels start right away
  useEffect(() => {
    if (!hasSlot || !active || !ready || !videosEnabled || tabHidden || reducedMotion) {
      setStreamReady(false);
      return;
    }
    const elapsedSinceWake = lastWakeAtRef.current ? Date.now() - lastWakeAtRef.current : 2000;
    if (elapsedSinceWake >= 1400) {
      setStreamReady(true);
      return;
    }
    const staggerMs = 30 + Math.min(280, colIdx * 38 + (cardIdx % 3) * 20);
    const timer = setTimeout(() => setStreamReady(true), staggerMs);
    return () => clearTimeout(timer);
  }, [hasSlot, active, ready, videosEnabled, tabHidden, reducedMotion, colIdx, cardIdx]);

  // Fast 0ms play/pause toggle without synchronous pipeline destruction
  useEffect(() => {
    const vid = videoRef.current;
    if (!vid || !hasSlot || !streamReady) return;
    if (active && !tabHidden && videosEnabled && !scrollPausedRef.current) {
      vid.muted = true;
      vid.defaultMuted = true;
      const p = vid.play();
      if (p && typeof p.catch === "function") p.catch(() => {});
    } else if (!vid.paused) {
      try { vid.pause(); } catch {}
    }
  }, [hasSlot, streamReady, active, tabHidden, videosEnabled]);

  // Deferred pipeline teardown when slot unmounts or hands off
  useEffect(() => {
    if (!hasSlot || !streamReady) return;
    const vid = videoRef.current;
    return () => {
      if (!vid) return;
      try {
        vid.pause();
        vid.removeAttribute("src");
        setTimeout(() => {
          try { vid.load(); } catch {}
        }, 40);
      } catch {}
    };
  }, [hasSlot, streamReady]);

  // Reverse columns start at translate3d(0, -50%, 0), so dupIdx === 1 holds Screen-1 visible cards
  const isInitialPriority = (isReverseCol ? dupIdx === 1 : dupIdx === 0) && cardIdx < (isMobile ? 5 : 4);

  return (
    <div
      ref={cardRef}
      className="sp-hero-reel"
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
      {hasSlot && streamReady && (
        <video
          ref={videoRef}
          src={`/reels/hero/${reel.code}.mp4`}
          poster={`/thumbnails/${reel.code}.webp`}
          muted
          autoPlay
          loop
          playsInline
          preload="auto"
          disablePictureInPicture
          disableRemotePlayback
          controls={false}
          aria-hidden="true"
          onPlaying={() => setIsPlaying(true)}
          onError={() => setIsPlaying(false)}
          className="sp-hero-reel-video"
          style={{ opacity: isPlaying ? 1 : 0 }}
        />
      )}
    </div>
  );
});

export default function HeroSection({ active = true }) {
  const heroRef = useRef(null);
  const stageRef = useRef(null);
  const cardsRegistryRef = useRef(new Map());
  const nodeToSlotRef = useRef(new Map());
  const scrollCtrlSubsRef = useRef(new Set());
  const scrollResumeTimerRef = useRef(null);
  const reconcileRafRef = useRef(0);
  const isPageScrollingRef = useRef(false);
  const sharedObserverRef = useRef(null);

  const [wallMounted, setWallMounted] = useState(false);
  const [ready, setReady] = useState(false);
  const [videosEnabled, setVideosEnabled] = useState(false);
  const [tabHidden, setTabHidden] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [viewportMode, setViewportMode] = useState("desktop");
  const [qualityTier, setQualityTier] = useState("high");
  const [slowNet, setSlowNet] = useState(false);
  const [wallSeed, setWallSeed] = useState(0);

  useEffect(() => {
    if (typeof window === "undefined") return;

    // Resolve visit seed, viewport mode, and device tier once before mounting the decorative reel wall
    // (eliminates SSR wrong-seed 56-image preload stampede on cold-cache devices)
    const visitCfg = getVisitHeroConfig();
    setWallSeed(visitCfg.wallSeed);
    setQualityTier(getQualityTier());

    const mq = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    if (mq?.matches) setReducedMotion(true);

    const updateMode = () => {
      const w = window.innerWidth;
      setViewportMode(w <= 760 ? "mobile" : w <= 1100 ? "tablet" : "desktop");
    };
    updateMode();

    const conn = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
    const syncConn = () => {
      if (!conn) return;
      setSlowNet(Boolean(conn.saveData || /2g|3g/.test(conn.effectiveType || "")));
    };
    syncConn();
    conn?.addEventListener?.("change", syncConn);

    setWallMounted(true);

    const onVisChange = () => setTabHidden(document.hidden);
    window.addEventListener("resize", updateMode, { passive: true });
    document.addEventListener("visibilitychange", onVisChange);

    let obs;
    let fallbackTimer;
    let videoUnlockTimer;

    const enableVideosAfterCurtain = () => {
      clearTimeout(videoUnlockTimer);
      setVideosEnabled(true);
    };

    const syncPreloaderState = () => {
      const preActive = document.body.classList.contains("sp-preloader-active");
      const prePriming = document.body.classList.contains("sp-preloader-priming");
      const preExiting = document.body.classList.contains("sp-preloader-exiting");
      const loaded = document.documentElement.classList.contains("sp-loaded");

      // Start silky thumbnail marquee right as curtain begins to lift (pure GPU translate3d, zero decoder spike)
      if (!preActive || loaded || mq?.matches || prePriming || preExiting) {
        setReady(true);
      }

      // Spin up H.264 <video> decoders ONLY once the 600ms curtain lift finishes so the curtain never drops frames
      if (!preActive || mq?.matches) {
        enableVideosAfterCurtain();
        return true;
      }
      if (preExiting && !videoUnlockTimer) {
        videoUnlockTimer = setTimeout(enableVideosAfterCurtain, 620);
      }
      return false;
    };

    const onPreloaderDone = () => {
      setReady(true);
      enableVideosAfterCurtain();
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
      conn?.removeEventListener?.("change", syncConn);
      obs?.disconnect();
      clearTimeout(fallbackTimer);
      clearTimeout(videoUnlockTimer);
    };
  }, []);

  useEffect(() => {
    if (typeof window === "undefined" || reducedMotion || !active) return;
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
  }, [active, reducedMotion]);

  // Zero-re-render active scroll decoder pause (frees GPU decoders while scrolling Hero <-> Selected Works)
  useEffect(() => {
    if (typeof window === "undefined" || reducedMotion) return;
    const onScroll = () => {
      if (!isPageScrollingRef.current) {
        isPageScrollingRef.current = true;
        scrollCtrlSubsRef.current.forEach((fn) => fn(true));
      }
      clearTimeout(scrollResumeTimerRef.current);
      scrollResumeTimerRef.current = setTimeout(() => {
        isPageScrollingRef.current = false;
        scrollCtrlSubsRef.current.forEach((fn) => fn(false));
      }, 150);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      clearTimeout(scrollResumeTimerRef.current);
    };
  }, [reducedMotion]);

  // Hardware-safe live video budget scaled by device quality tier + viewport + network
  const isMobile = viewportMode === "mobile";
  const isLowBudget = slowNet || qualityTier === "low" || qualityTier === "off";
  const isMedBudget = !isLowBudget && qualityTier === "medium";
  const capTable = isLowBudget ? HERO_SLOW_CAPS : isMedBudget ? HERO_MED_CAPS : HERO_COL_CAPS;
  const colCaps = capTable[viewportMode] || capTable.desktop;

  const stateRef = useRef({ active, ready, videosEnabled, tabHidden, reducedMotion, colCaps });
  stateRef.current = { active, ready, videosEnabled, tabHidden, reducedMotion, colCaps };

  // Zone-priority per-column scheduler: incoming reels start playing BEFORE crossing the middle
  const reconcileSlotsRef = useRef(() => {});
  reconcileSlotsRef.current = () => {
    const { active: isAct, ready: isRdy, videosEnabled: isVid, tabHidden: isHid, reducedMotion: isRed, colCaps: caps } = stateRef.current;
    const registry = cardsRegistryRef.current;

    if (!isAct || !isRdy || !isVid || isHid || isRed) {
      registry.forEach((info) => {
        if (info.granted) {
          info.granted = false;
          info.onGrant(false);
        }
      });
      return;
    }

    if (isPageScrollingRef.current) return;

    const vh = heroRef.current?.clientHeight || window.innerHeight || 800;
    const now = Date.now();
    const minPlayMs = 2500;
    const byCol = new Map();

    registry.forEach((info) => {
      if (!info.inView || !info.node) return;
      const rect = info.node.getBoundingClientRect();
      if (rect.height <= 0) return;
      const visTop = Math.max(rect.top, 0);
      const visBottom = Math.min(rect.bottom, vh);
      const visFrac = Math.max(0, visBottom - visTop) / rect.height;
      if (visFrac < 0.18) return;

      const centerNorm = ((rect.top + rect.bottom) * 0.5) / vh;
      const heldLongEnough = !info.granted || now - (info.grantedAt || 0) >= minPlayMs;
      let score;
      if (!info.isReverseCol) {
        // Scrolling bottom -> top: prefer freshly entered lower-middle cards (ideal ~0.64)
        score = Math.abs(centerNorm - 0.64) + (centerNorm < 0.34 ? 1.0 : 0);
        if (info.granted && (!heldLongEnough || centerNorm >= 0.30)) score -= heldLongEnough ? 0.15 : 2.0;
      } else {
        // Scrolling top -> bottom: prefer freshly entered upper-middle cards (ideal ~0.36)
        score = Math.abs(centerNorm - 0.36) + (centerNorm > 0.66 ? 1.0 : 0);
        if (info.granted && (!heldLongEnough || centerNorm <= 0.70)) score -= heldLongEnough ? 0.15 : 2.0;
      }

      let bucket = byCol.get(info.colIdx);
      if (!bucket) {
        bucket = [];
        byCol.set(info.colIdx, bucket);
      }
      bucket.push({ info, score });
    });

    const winners = new Set();
    byCol.forEach((candidates, colIdx) => {
      const cap = caps[colIdx] ?? 0;
      if (cap <= 0) return;
      candidates.sort((a, b) => a.score - b.score);
      for (let i = 0; i < Math.min(cap, candidates.length); i++) {
        winners.add(candidates[i].info.slotId);
      }
    });

    registry.forEach((info) => {
      const shouldGrant = winners.has(info.slotId);
      if (info.granted !== shouldGrant) {
        info.granted = shouldGrant;
        info.grantedAt = shouldGrant ? now : 0;
        info.onGrant(shouldGrant);
      }
    });
  };

  const scheduleReconcile = useMemo(
    () => () => {
      if (reconcileRafRef.current) return;
      reconcileRafRef.current = requestAnimationFrame(() => {
        reconcileRafRef.current = 0;
        reconcileSlotsRef.current();
      });
    },
    []
  );

  // Single shared IntersectionObserver for all Hero reel cards
  useEffect(() => {
    if (typeof window === "undefined" || typeof IntersectionObserver === "undefined" || reducedMotion) {
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        for (let i = 0; i < entries.length; i++) {
          const entry = entries[i];
          const slotId = nodeToSlotRef.current.get(entry.target);
          if (!slotId) continue;
          const info = cardsRegistryRef.current.get(slotId);
          if (info) {
            info.inView = entry.isIntersecting;
          }
        }
        scheduleReconcile();
      },
      { rootMargin: "0px 0px 0px 0px", threshold: [0, 0.18, 0.45, 0.75] }
    );
    sharedObserverRef.current = observer;
    nodeToSlotRef.current.forEach((_, node) => observer.observe(node));
    return () => {
      observer.disconnect();
      if (sharedObserverRef.current === observer) {
        sharedObserverRef.current = null;
      }
    };
  }, [reducedMotion, scheduleReconcile]);

  // Re-evaluate immediately on activation/viewport change and periodically as cards glide across the middle
  useEffect(() => {
    reconcileSlotsRef.current();
    if (!active || !ready || !videosEnabled || tabHidden || reducedMotion) return;
    const interval = setInterval(() => reconcileSlotsRef.current(), 850);
    return () => clearInterval(interval);
  }, [active, ready, videosEnabled, tabHidden, reducedMotion, colCaps]);

  useEffect(() => {
    return () => {
      if (reconcileRafRef.current) cancelAnimationFrame(reconcileRafRef.current);
    };
  }, []);

  const registerCard = useMemo(
    () => (entry) => {
      const registry = cardsRegistryRef.current;
      const nodeMap = nodeToSlotRef.current;
      const info = { ...entry, inView: false, granted: false };
      registry.set(entry.slotId, info);
      nodeMap.set(entry.node, entry.slotId);
      sharedObserverRef.current?.observe(entry.node);
      return () => {
        sharedObserverRef.current?.unobserve(entry.node);
        nodeMap.delete(entry.node);
        registry.delete(entry.slotId);
      };
    },
    []
  );

  const registerScrollCtrl = useMemo(
    () => (fn) => {
      scrollCtrlSubsRef.current.add(fn);
      fn(isPageScrollingRef.current);
      return () => scrollCtrlSubsRef.current.delete(fn);
    },
    []
  );

  const columnCount = viewportMode === "mobile" ? 6 : viewportMode === "tablet" ? 6 : 7;

  const columnsData = useMemo(
    () => (wallMounted ? buildDisjointColumns(columnCount, isMobile, wallSeed) : []),
    [wallMounted, columnCount, isMobile, wallSeed]
  );

  return (
    <section
      id="hero"
      ref={heroRef}
      aria-label="Hero Introduction"
      className={`sp-hero ${ready ? "sp-hero-ready" : ""} ${!active || tabHidden ? "sp-hero-paused" : ""}`}
    >
      {/* ShaadiPitara maroon texture surface */}
      <div className="sp-hero-texture" aria-hidden="true" />

      {/* Full-bleed vertical tilted reel columns (masked softly beneath typography) */}
      <div className="sp-hero-stage" ref={stageRef} aria-hidden="true">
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
                    {cards.map(({ reel, cardIdx }) => {
                      const slotId = `${cIdx}-${dupIdx}-${cardIdx}`;
                      const isReverseCol = direction === "reverse";
                      return (
                        <HeroReelCard
                          key={slotId}
                          slotId={slotId}
                          reel={reel}
                          colIdx={cIdx}
                          dupIdx={dupIdx}
                          cardIdx={cardIdx}
                          isReverseCol={isReverseCol}
                          isMobile={isMobile}
                          active={active}
                          ready={ready}
                          videosEnabled={videosEnabled}
                          tabHidden={tabHidden}
                          reducedMotion={reducedMotion}
                          registerCard={registerCard}
                          registerScrollCtrl={registerScrollCtrl}
                        />
                      );
                    })}
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="sp-hero-edge-fade" aria-hidden="true" />

      {/* Clean Editorial Typography Lockup — No Hero buttons */}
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
    </section>
  );
}
