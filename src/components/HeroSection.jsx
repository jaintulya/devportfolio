"use client";

import { memo, useEffect, useMemo, useRef, useState } from "react";
import {
  HERO_80_SLOTS,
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
  isVideoCandidate,
  isMobile,
  active,
  ready,
  videosEnabled,
  tabHidden,
  reducedMotion,
  observeCard,
  requestVideoSlot,
  releaseVideoSlot,
  registerWaiter,
  unregisterWaiter,
  registerScrollCtrl,
}) {
  const cardRef = useRef(null);
  const videoRef = useRef(null);
  const lastWakeAtRef = useRef(0);
  const wasActiveRef = useRef(false);
  const scrollPausedRef = useRef(false);
  const [inView, setInView] = useState(false);
  const [hasSlot, setHasSlot] = useState(false);
  const [streamReady, setStreamReady] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [inactiveReleased, setInactiveReleased] = useState(false);
  const [retryToken, setRetryToken] = useState(0);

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
    if (!isVideoCandidate) return;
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
  }, [isVideoCandidate, active, tabHidden, videosEnabled, registerScrollCtrl]);

  // Shared single IntersectionObserver gate (eliminates 100+ per-card observer instances)
  useEffect(() => {
    if (!isVideoCandidate || reducedMotion) return;
    const node = cardRef.current;
    if (!node) return;
    return observeCard(node, (isIntersecting) => {
      setInView(isIntersecting);
    });
  }, [isVideoCandidate, reducedMotion, observeCard]);

  // Pause instantaneously when Hero leaves view; stagger teardown after Works settles
  useEffect(() => {
    if (active && !tabHidden) {
      setInactiveReleased(false);
      return;
    }
    const vid = videoRef.current;
    if (vid && !vid.paused) {
      try { vid.pause(); } catch {}
    }
    const releaseDelay = 480 + colIdx * 65 + (cardIdx % 5) * 45;
    const timer = setTimeout(() => setInactiveReleased(true), releaseDelay);
    return () => clearTimeout(timer);
  }, [active, tabHidden, colIdx, cardIdx]);

  useEffect(() => {
    const wantsPlay =
      (isVideoCandidate || hasSlot) &&
      inView &&
      ready &&
      videosEnabled &&
      !reducedMotion &&
      !inactiveReleased &&
      ((active && !tabHidden) || hasSlot);
    if (!wantsPlay) {
      unregisterWaiter(slotId);
      setHasSlot(false);
      setStreamReady(false);
      setIsPlaying(false);
      releaseVideoSlot(slotId);
      return;
    }

    const granted = requestVideoSlot(slotId);
    setHasSlot(granted);
    if (!granted) {
      setStreamReady(false);
      setIsPlaying(false);
      registerWaiter(slotId, () => setRetryToken((t) => (t + 1) % 10000));
    } else {
      unregisterWaiter(slotId);
    }
  }, [
    isVideoCandidate,
    inView,
    active,
    ready,
    videosEnabled,
    tabHidden,
    reducedMotion,
    inactiveReleased,
    hasSlot,
    slotId,
    retryToken,
    requestVideoSlot,
    releaseVideoSlot,
    registerWaiter,
    unregisterWaiter,
  ]);

  useEffect(() => {
    return () => {
      unregisterWaiter(slotId);
      releaseVideoSlot(slotId);
    };
  }, [slotId, unregisterWaiter, releaseVideoSlot]);

  // Smooth staggered decoder wake-up right after curtain clears so initial wave never spikes GPU
  useEffect(() => {
    if (!hasSlot) {
      setStreamReady(false);
      return;
    }
    const elapsedSinceWake = lastWakeAtRef.current ? Date.now() - lastWakeAtRef.current : 2000;
    if (elapsedSinceWake >= 1600) {
      setStreamReady(true);
      return;
    }
    const staggerMs = 45 + Math.min(480, colIdx * 55 + (cardIdx % 4) * 35);
    const timer = setTimeout(() => setStreamReady(true), staggerMs);
    return () => clearTimeout(timer);
  }, [hasSlot, colIdx, cardIdx]);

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

  // Deferred pipeline teardown when slot unmounts or scrolls out of view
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

  const isInitialPriority = dupIdx === 0 && cardIdx < (isMobile ? 4 : 3);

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
        fetchPriority={isInitialPriority ? "auto" : "low"}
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
  const activeVideoSlotsRef = useRef(new Set());
  const slotNotifyTimerRef = useRef(null);
  const waitersRef = useRef(new Map());
  const scrollCtrlSubsRef = useRef(new Set());
  const scrollResumeTimerRef = useRef(null);
  const isPageScrollingRef = useRef(false);
  const sharedObserverRef = useRef(null);
  const sharedObserverMapRef = useRef(new Map());

  const [wallMounted, setWallMounted] = useState(false);
  const [ready, setReady] = useState(false);
  const [videosEnabled, setVideosEnabled] = useState(false);
  const [tabHidden, setTabHidden] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [viewportMode, setViewportMode] = useState("desktop");
  const [qualityTier, setQualityTier] = useState("high");
  const [slowNet, setSlowNet] = useState(false);
  const [wallSeed, setWallSeed] = useState(0);
  const [maskStep, setMaskStep] = useState(0);

  useEffect(() => {
    if (typeof window === "undefined") return;

    // Resolve visit seed, viewport mode, and device tier once before mounting the decorative reel wall
    // (eliminates SSR wrong-seed 56-image preload stampede on cold-cache devices)
    const visitCfg = getVisitHeroConfig();
    setWallSeed(visitCfg.wallSeed);
    setMaskStep(visitCfg.maskStep);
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

  // Single shared IntersectionObserver for all Hero reel cards
  const isMobile = viewportMode === "mobile";
  useEffect(() => {
    if (typeof window === "undefined" || typeof IntersectionObserver === "undefined" || reducedMotion) {
      return;
    }
    const map = sharedObserverMapRef.current;
    const observer = new IntersectionObserver(
      (entries) => {
        for (let i = 0; i < entries.length; i++) {
          const entry = entries[i];
          const cb = map.get(entry.target);
          if (cb) cb(entry.isIntersecting);
        }
      },
      { rootMargin: isMobile ? "-6% 0px -6% 0px" : "-10% 0px -10% 0px", threshold: 0.18 }
    );
    sharedObserverRef.current = observer;
    map.forEach((_, node) => observer.observe(node));
    return () => {
      observer.disconnect();
      if (sharedObserverRef.current === observer) {
        sharedObserverRef.current = null;
      }
    };
  }, [isMobile, reducedMotion]);

  const observeCard = useMemo(
    () => (node, cb) => {
      const map = sharedObserverMapRef.current;
      map.set(node, cb);
      sharedObserverRef.current?.observe(node);
      return () => {
        map.delete(node);
        sharedObserverRef.current?.unobserve(node);
      };
    },
    []
  );

  // Hardware-safe live video budget scaled by device quality tier + viewport + network
  const isLowBudget = slowNet || qualityTier === "low" || qualityTier === "off";
  const isMedBudget = !isLowBudget && qualityTier === "medium";
  const capTable = isLowBudget ? HERO_SLOW_CAPS : isMedBudget ? HERO_MED_CAPS : HERO_COL_CAPS;
  const colCaps = capTable[viewportMode] || capTable.desktop;
  const maxConcurrentVideos = colCaps.reduce((sum, n) => sum + n, 0);

  const requestVideoSlot = useMemo(
    () => (id) => {
      const set = activeVideoSlotsRef.current;
      const colStr = id.split("-")[0];
      const colPrefix = `${colStr}-`;
      const colNum = Number(colStr);
      const perColCap = colCaps[colNum] ?? 1;
      let colActive = 0;
      for (const existingId of set) {
        if (existingId.startsWith(colPrefix)) colActive++;
      }
      if (set.has(id)) {
        if (set.size > maxConcurrentVideos || colActive > perColCap) {
          set.delete(id);
          return false;
        }
        return true;
      }
      if (set.size >= maxConcurrentVideos || colActive >= perColCap) return false;
      set.add(id);
      return true;
    },
    [maxConcurrentVideos, colCaps]
  );

  const registerWaiter = useMemo(
    () => (id, fn) => {
      waitersRef.current.set(id, fn);
    },
    []
  );

  const unregisterWaiter = useMemo(
    () => (id) => {
      waitersRef.current.delete(id);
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

  const releaseVideoSlot = useMemo(
    () => (id) => {
      if (activeVideoSlotsRef.current.delete(id)) {
        if (!slotNotifyTimerRef.current && waitersRef.current.size > 0) {
          slotNotifyTimerRef.current = setTimeout(() => {
            slotNotifyTimerRef.current = null;
            waitersRef.current.forEach((cb) => cb());
          }, 80);
        }
      }
    },
    []
  );

  useEffect(() => () => clearTimeout(slotNotifyTimerRef.current), []);

  // Rotate which 80% subset plays every 8.5s (+1 phase step gently trades 2 cards/col cleanly)
  // Keep per-visit maskStep fixed so playing reels never pause mid-scroll in central columns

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
                      const isVideoCandidate = HERO_80_SLOTS.has((cardIdx + cIdx * 2 + maskStep) % 10);
                      return (
                        <HeroReelCard
                          key={slotId}
                          slotId={slotId}
                          reel={reel}
                          colIdx={cIdx}
                          dupIdx={dupIdx}
                          cardIdx={cardIdx}
                          isVideoCandidate={isVideoCandidate}
                          isMobile={isMobile}
                          active={active}
                          ready={ready}
                          videosEnabled={videosEnabled}
                          tabHidden={tabHidden}
                          reducedMotion={reducedMotion}
                          observeCard={observeCard}
                          requestVideoSlot={requestVideoSlot}
                          releaseVideoSlot={releaseVideoSlot}
                          registerWaiter={registerWaiter}
                          unregisterWaiter={unregisterWaiter}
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
