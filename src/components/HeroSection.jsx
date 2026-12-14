"use client";

import { memo, useEffect, useMemo, useRef, useState } from "react";
import "./HeroSection.css";

// 24 lightest non-CKP Vercel-hosted (/reels/*.mp4) wedding reels (1.18 MB – 4.24 MB)
// Ensures fast simultaneous decoding across ALL visible cards while keeping 3 consecutive columns 100% disjoint
const HERO_WALL_REELS = [
  { code: "Dd3-RGgT8Ry", title: "Partner in Crime", tone1: "#80668e", tone2: "#302638" },
  { code: "DfMvmhVzEyr", title: "Written in the Stars", tone1: "#bd956c", tone2: "#47352b" },
  { code: "Dgm_bvXMfNK", title: "No Rules Tonight", tone1: "#826b9d", tone2: "#292432" },
  { code: "Df4tDmzsE6k", title: "Desi Maximalism", tone1: "#a86b61", tone2: "#392629" },
  { code: "DSZXCFsjEw-", title: "Afro Carnival Staging", tone1: "#c27b50", tone2: "#4a2c24" },
  { code: "DgteaanBYvf", title: "Dil Se Friends Forever", tone1: "#c58b91", tone2: "#50333e" },
  { code: "DfEFeBDoc0Q", title: "BTS Spin Transition", tone1: "#826b9d", tone2: "#292432" },
  { code: "Dgj87fBh2N9", title: "Whatever the Bride Says", tone1: "#c58b91", tone2: "#50333e" },
  { code: "Dgg1iqeolh4", title: "Clock-It Carnival", tone1: "#a96a67", tone2: "#3b2527" },
  { code: "DgsjUzhqHZS", title: "Home Mehendi Magic", tone1: "#93905c", tone2: "#343322" },
  { code: "DgPs-62T10W", title: "Feels Like Home", tone1: "#bd956c", tone2: "#47352b" },
  { code: "DgeTy0OIKhS", title: "When the Bride Calls", tone1: "#c27b50", tone2: "#4a2c24" },
  { code: "DgwZbWLzo78", title: "Holding Hands Forever", tone1: "#9b657e", tone2: "#30232e" },
  { code: "DgwI4sOvfUB", title: "Mehendi Couture Vibe", tone1: "#93905c", tone2: "#343322" },
  { code: "DgzIDAGM7gL", title: "D | D Sangeet", tone1: "#9b657e", tone2: "#30232e" },
  { code: "DdjMVHSM9bC", title: "Courtyard Grace", tone1: "#a96a67", tone2: "#3b2527" },
  { code: "DdRKzzLsofT", title: "Symmetrical Film Cut", tone1: "#80668e", tone2: "#302638" },
  { code: "DdeBF9szcm5", title: "Stop & Stare Cut", tone1: "#c58b91", tone2: "#50333e" },
  { code: "DfZaLrdTG76", title: "Haldi Embrace Chaos", tone1: "#bd956c", tone2: "#47352b" },
  { code: "DeR1Ab7MQKK", title: "Opposites or Vibe Match?", tone1: "#9b657e", tone2: "#30232e" },
  { code: "DgbrT6OIDFb", title: "The Grand Carnival", tone1: "#c27b50", tone2: "#4a2c24" },
  { code: "DdgURc9z5DC", title: "Crimson Obsession", tone1: "#a86b61", tone2: "#392629" },
  { code: "DgmibDNhaNW", title: "Their Favourite Girl", tone1: "#826b9d", tone2: "#292432" },
  { code: "Dgzbk3szn34", title: "This Is the Indian Wedding", tone1: "#93905c", tone2: "#343322" },
];

// Anti-clump 60% schedule (6 playing, 4 static): never allows 2 static reels vertically OR horizontally adjacent
const HERO_60_SLOTS = new Set([0, 2, 4, 5, 7, 9]);

// Balanced per-column slot quotas whose sum === maxConcurrentVideos so NO column ever starves
const HERO_COL_CAPS = {
  desktop: [2, 2, 2, 3, 2, 2, 3, 2, 2], // sum = 20 across 9 columns (~60% live evenly distributed)
  tablet: [2, 2, 2, 3, 2, 3, 2, 2],     // sum = 18 across 8 columns
  mobile: [2, 2, 3, 2, 3, 2],           // sum = 14 across 6 columns
};

// Lightweight fallback quotas on slow connections (saveData / 2G / 3G): 1 live reel cleanly per column
const HERO_SLOW_CAPS = {
  desktop: [1, 1, 1, 1, 1, 1, 1, 1, 1], // sum = 9
  tablet: [1, 1, 1, 1, 1, 1, 1, 1],     // sum = 8
  mobile: [1, 1, 1, 1, 1, 1],           // sum = 6
};

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function buildShuffledPool(seed) {
  const pool = [...HERO_WALL_REELS];
  if (!seed) return pool;
  const rng = mulberry32(seed);
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool;
}

/**
 * Generates 10-card columns where adjacent columns never share reels
 * (10 + 10 = 20 < 24 guarantees zero adjacent duplicates without fallback).
 * Uses a per-visit random seed so every visit starts with a fresh wall layout,
 * while dynamic maskStep keeps 60% live across every column without clumps.
 */
function buildDisjointColumns(columnCount, isMobile, seed = 0) {
  const cardsPerSet = 10;
  const pool = buildShuffledPool(seed);
  const usageCount = new Map(pool.map((r) => [r.code, 0]));
  const columns = [];
  let cursor = seed ? Math.floor(mulberry32(seed + 17)() * pool.length) : 0;

  for (let cIdx = 0; cIdx < columnCount; cIdx++) {
    const prevColCodes = cIdx > 0 ? new Set(columns[cIdx - 1].cards.map((c) => c.reel.code)) : new Set();
    const prev2ColCodes = cIdx > 1 ? new Set(columns[cIdx - 2].cards.map((c) => c.reel.code)) : new Set();
    const prev3ColCodes = cIdx > 2 ? new Set(columns[cIdx - 3].cards.map((c) => c.reel.code)) : new Set();
    const thisColCodes = new Set();
    const chosen = [];

    for (let cardIdx = 0; cardIdx < cardsPerSet; cardIdx++) {
      let best = null;
      let bestScore = Infinity;

      for (let k = 0; k < pool.length; k++) {
        const candidate = pool[(cursor + k) % pool.length];
        if (thisColCodes.has(candidate.code) || prevColCodes.has(candidate.code)) {
          continue;
        }
        const penalty =
          (usageCount.get(candidate.code) || 0) * 10 +
          (prev2ColCodes.has(candidate.code) ? 20 : 0) +
          (prev3ColCodes.has(candidate.code) ? 5 : 0);
        if (penalty < bestScore) {
          bestScore = penalty;
          best = candidate;
        }
      }

      if (!best) {
        best = pool[(cursor + cardIdx) % pool.length];
      }

      cursor = (pool.indexOf(best) + 3) % pool.length;
      thisColCodes.add(best.code);
      usageCount.set(best.code, (usageCount.get(best.code) || 0) + 1);

      chosen.push({ reel: best, cardIdx });
    }

    const speedSec = isMobile ? 36 + (cIdx % 4) * 6 : 52 + (cIdx % 4) * 10;
    columns.push({
      cIdx,
      duration: `${speedSec}s`,
      direction: cIdx % 2 ? "reverse" : "normal",
      cards: chosen,
    });
  }

  return columns;
}

const HeroReelCard = memo(function HeroReelCard({
  reel,
  slotId,
  colIdx,
  cardIdx,
  isVideoCandidate,
  isMobile,
  active,
  ready,
  tabHidden,
  reducedMotion,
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
    const isNowActive = Boolean(active && ready && !tabHidden);
    if (isNowActive && !wasActiveRef.current) {
      lastWakeAtRef.current = Date.now();
    }
    wasActiveRef.current = isNowActive;
  }, [active, ready, tabHidden]);

  // Direct DOM scroll-pause controller (zero React re-renders during page scrolling)
  useEffect(() => {
    if (!isVideoCandidate) return;
    return registerScrollCtrl((isScrolling) => {
      scrollPausedRef.current = isScrolling;
      const vid = videoRef.current;
      if (!vid) return;
      if (isScrolling) {
        if (!vid.paused) try { vid.pause(); } catch {}
      } else if (active && !tabHidden) {
        vid.muted = true;
        vid.defaultMuted = true;
        const p = vid.play();
        if (p && typeof p.catch === "function") p.catch(() => {});
      }
    });
  }, [isVideoCandidate, active, tabHidden, registerScrollCtrl]);

  useEffect(() => {
    if (!isVideoCandidate || reducedMotion) return;
    const node = cardRef.current;
    if (!node || typeof IntersectionObserver === "undefined") return;

    // Gentle pre-roll inside top/bottom vignette lets newly entering cards decode BEFORE clear visibility
    const observer = new IntersectionObserver(
      ([entry]) => {
        setInView(entry.isIntersecting);
      },
      { rootMargin: isMobile ? "12px 0px 12px 0px" : "20px 0px 20px 0px", threshold: 0.01 }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [isVideoCandidate, isMobile, reducedMotion]);

  // Pause instantaneously when Hero leaves view; stagger MediaPlayer teardown well after Works settles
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
      isVideoCandidate &&
      inView &&
      ready &&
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

  // Smooth staggered decoder wake-up on initial reveal OR when scrolling back up from Selected Works
  useEffect(() => {
    if (!hasSlot) {
      setStreamReady(false);
      return;
    }
    const elapsedSinceWake = lastWakeAtRef.current ? Date.now() - lastWakeAtRef.current : 2000;
    if (elapsedSinceWake >= 1400) {
      setStreamReady(true);
      return;
    }
    const staggerMs = 90 + Math.min(760, colIdx * 55 + (cardIdx % 5) * 38);
    const timer = setTimeout(() => setStreamReady(true), staggerMs);
    return () => clearTimeout(timer);
  }, [hasSlot, colIdx, cardIdx]);

  // Fast 0ms play/pause toggle without synchronous pipeline destruction
  useEffect(() => {
    const vid = videoRef.current;
    if (!vid || !hasSlot || !streamReady) return;
    if (active && !tabHidden && !scrollPausedRef.current) {
      vid.muted = true;
      vid.defaultMuted = true;
      const p = vid.play();
      if (p && typeof p.catch === "function") p.catch(() => {});
    } else if (!vid.paused) {
      try { vid.pause(); } catch {}
    }
  }, [hasSlot, streamReady, active, tabHidden]);

  // Non-blocking deferred pipeline teardown ONLY when <video> slot genuinely unmounts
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

  const isInitialPriority = cardIdx < 4;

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
        fetchPriority={isInitialPriority ? "high" : "low"}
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

  const [ready, setReady] = useState(false);
  const [tabHidden, setTabHidden] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [viewportMode, setViewportMode] = useState("desktop");
  const [slowNet, setSlowNet] = useState(false);
  const [wallSeed, setWallSeed] = useState(0);
  const [maskStep, setMaskStep] = useState(0);

  useEffect(() => {
    if (typeof window === "undefined") return;
    // Pick fresh random order & initial anti-clump playback phase on each visit (post-hydration)
    const rand =
      window.crypto?.getRandomValues
        ? window.crypto.getRandomValues(new Uint32Array(2))
        : [Math.floor(Math.random() * 0x7fffffff), Math.floor(Math.random() * 5)];
    setWallSeed((rand[0] % 0x7ffffffe) + 1);
    setMaskStep((rand[1] % 5) * 2);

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

    const onVisChange = () => setTabHidden(document.hidden);
    window.addEventListener("resize", updateMode, { passive: true });
    document.addEventListener("visibilitychange", onVisChange);

    const checkReady = () => {
      const preActive = document.body.classList.contains("sp-preloader-active");
      const preExiting = document.body.classList.contains("sp-preloader-exiting");
      const loaded = document.documentElement.classList.contains("sp-loaded");
      if (!preActive || preExiting || loaded || mq?.matches) {
        setReady(true);
        return true;
      }
      return false;
    };

    let obs;
    let fallbackTimer;
    if (!checkReady()) {
      obs = new MutationObserver(() => {
        if (checkReady()) {
          obs?.disconnect();
          clearTimeout(fallbackTimer);
        }
      });
      obs.observe(document.body, { attributes: true, attributeFilter: ["class"] });
      obs.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
      fallbackTimer = setTimeout(() => setReady(true), 4400);
    }

    return () => {
      window.removeEventListener("resize", updateMode);
      document.removeEventListener("visibilitychange", onVisChange);
      conn?.removeEventListener?.("change", syncConn);
      obs?.disconnect();
      clearTimeout(fallbackTimer);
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

  // Balanced 60% total cap on normal connections; auto-scales cleanly to 1/column on slow 2G/3G or Save-Data
  const capTable = slowNet ? HERO_SLOW_CAPS : HERO_COL_CAPS;
  const colCaps = capTable[viewportMode] || capTable.desktop;
  const maxConcurrentVideos = slowNet
    ? (viewportMode === "mobile" ? 6 : viewportMode === "tablet" ? 8 : 9)
    : (viewportMode === "mobile" ? 14 : viewportMode === "tablet" ? 18 : 20);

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
            // Wake waiting cards across all columns so newly rotated or in-view slots never starve
            waitersRef.current.forEach((cb) => cb());
          }, 80);
        }
      }
    },
    []
  );

  useEffect(() => () => clearTimeout(slotNotifyTimerRef.current), []);

  // Rotate which 60% subset plays every 8.5s (+2 phase step keeps zero vertical/horizontal clumping
  // while cycling turns so every reel plays one by one without jarring all-at-once restarts)
  useEffect(() => {
    if (!ready || !active || tabHidden || reducedMotion || slowNet) return;
    const id = setInterval(() => {
      setMaskStep((prev) => (prev + 2) % 10);
    }, 8500);
    return () => clearInterval(id);
  }, [ready, active, tabHidden, reducedMotion, slowNet]);

  const columnCount = viewportMode === "mobile" ? 6 : viewportMode === "tablet" ? 8 : 9;
  const isMobile = viewportMode === "mobile";

  const columnsData = useMemo(
    () => buildDisjointColumns(columnCount, isMobile, wallSeed),
    [columnCount, isMobile, wallSeed]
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
                      const isVideoCandidate = HERO_60_SLOTS.has((cardIdx + cIdx + maskStep) % 10);
                      return (
                        <HeroReelCard
                          key={slotId}
                          slotId={slotId}
                          reel={reel}
                          colIdx={cIdx}
                          cardIdx={cardIdx}
                          isVideoCandidate={isVideoCandidate}
                          isMobile={isMobile}
                          active={active}
                          ready={ready}
                          tabHidden={tabHidden}
                          reducedMotion={reducedMotion}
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
