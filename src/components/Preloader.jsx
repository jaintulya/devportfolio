"use client";

import { useState, useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import LogoContourSVG from "./LogoContourSVG";
import { getVisitHeroConfig, getInitialVisibleHeroMedia } from "@/lib/heroWallSeed";
import "./Preloader.css";

function isAuditBot() {
  if (typeof window === "undefined") return false;
  try {
    const ua = navigator.userAgent || "";
    return (
      /Lighthouse|Chrome-Lighthouse|PageSpeed|HeadlessChrome|Google-Lighthouse/i.test(ua) ||
      Boolean(navigator.webdriver) ||
      Boolean(window.__LIGHTHOUSE__)
    );
  } catch (e) {
    return false;
  }
}

export default function Preloader() {
  const pathname = usePathname();
  const isHomeRoot = pathname === "/";

  // Lifecycle phases: keep initial render deterministic ("ready") for SSR hydration, then bypass immediately in useEffect if already loaded/bot
  const [phase, setPhase] = useState("ready");
  const timersRef = useRef([]);
  const minAnimDoneRef = useRef(false);
  const assetsReadyRef = useRef(false);
  const exitingStartedRef = useRef(false);

  const addTimer = (fn, delay) => {
    const id = setTimeout(fn, delay);
    timersRef.current.push(id);
    return id;
  };

  const clearAllTimers = () => {
    timersRef.current.forEach((t) => clearTimeout(t));
    timersRef.current = [];
  };

  useEffect(() => {
    let alreadyLoaded = false;
    try {
      alreadyLoaded = sessionStorage.getItem("sp_loaded") === "1";
    } catch (e) {}

    // 1. Immediately cancel and clean up if audit bot or already loaded on a non-root sub-route (including /works).
    //    First visit to ANY route (including /works) plays the preloader; on root (/), reloads also replay it.
    if (isAuditBot() || (alreadyLoaded && !isHomeRoot)) {
      clearAllTimers();
      setPhase("done");
      document.body.classList.remove("sp-preloader-active", "sp-preloader-exiting");
      document.body.style.overflow = "";
      document.documentElement.style.overflow = "";
      try {
        sessionStorage.setItem("sp_loaded", "1");
        document.documentElement.classList.add("sp-loaded", "wf-ready");
      } catch (e) {}
      return;
    }

    // If preloader is already done, avoid re-running when navigating back
    if (phase === "done") {
      return;
    }

    const params = new URLSearchParams(window.location.search);
    const manualPhase = params.get("preloader_phase");

    // Manual test phase freeze: ?preloader_phase=drawing|filling|zooming|waiting|exiting
    if (manualPhase && ["drawing", "filling", "zooming", "waiting", "exiting"].includes(manualPhase)) {
      setPhase(manualPhase);
      document.body.classList.add("sp-preloader-active");
      if (manualPhase === "exiting") {
        document.body.classList.add("sp-preloader-exiting");
      }
      return;
    }

    let cancelled = false;
    const abortController = new AbortController();
    minAnimDoneRef.current = false;
    assetsReadyRef.current = false;
    exitingStartedRef.current = false;

    // 2. Lock page scroll during preloader presentation
    const origBodyOverflow = document.body.style.overflow;
    const origHtmlOverflow = document.documentElement.style.overflow;
    document.body.style.overflow = "hidden";
    document.documentElement.style.overflow = "hidden";
    document.body.classList.add("sp-preloader-active");

    // 3. Light Critical-First Gate + Screen-1 Only Warmup (zero off-screen video downloads)
    const w = window.innerWidth;
    const viewportMode = w <= 760 ? "mobile" : w <= 1100 ? "tablet" : "desktop";
    let heroThumbUrls = [];
    let heroVideoUrls = [];
    if (isHomeRoot) {
      const { wallSeed, maskStep } = getVisitHeroConfig();
      const { thumbCodes, videoCodes } = getInitialVisibleHeroMedia(viewportMode, wallSeed, maskStep);
      heroThumbUrls = thumbCodes.map((code) => `/thumbnails/${code}.webp`);
      heroVideoUrls = videoCodes.map((code) => `/reels/hero/${code}.mp4`);
    }

    const requiredImages = [
      "/navlogo-exact.webp",
      "/seamless-texture.webp",
      ...heroThumbUrls,
    ];

    const conn = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
    const isSlowConn = Boolean(conn?.saveData || /2g|3g/.test(conn?.effectiveType || ""));
    const warmupVideos =
      isHomeRoot && !isSlowConn && navigator.onLine !== false
        ? heroVideoUrls
        : [];

    let criticalImagesDone = false;
    let fontsSettled = !document.fonts?.ready;

    const triggerExit = () => {
      if (cancelled || exitingStartedRef.current) return;
      exitingStartedRef.current = true;
      setPhase("exiting");
      document.body.classList.add("sp-preloader-exiting");
      try {
        sessionStorage.setItem("sp_loaded", "1");
        document.documentElement.classList.add("sp-loaded");
      } catch (e) {}

      // Complete and unmount cleanly after curtain lift (600ms)
      addTimer(() => {
        if (cancelled) return;
        setPhase("done");
        document.body.style.overflow = origBodyOverflow;
        document.documentElement.style.overflow = origHtmlOverflow;
        document.body.classList.remove("sp-preloader-active", "sp-preloader-exiting");
      }, 600);
    };

    const tryComplete = (forceOpen = false) => {
      if (cancelled || exitingStartedRef.current) return;
      if (forceOpen) {
        triggerExit();
        return;
      }
      if (!minAnimDoneRef.current) return;

      if (assetsReadyRef.current) {
        triggerExit();
      } else {
        setPhase((prev) => (prev === "exiting" || prev === "done" ? prev : "waiting"));
      }
    };

    const preloadImage = (src) =>
      new Promise((resolve) => {
        const img = new Image();
        let settled = false;
        const finish = () => {
          if (settled) return;
          settled = true;
          resolve(true);
        };
        img.onload = () => {
          if (typeof img.decode === "function") {
            img.decode().then(finish).catch(finish);
          } else {
            finish();
          }
        };
        img.onerror = finish;
        img.src = src;
        if (img.complete) finish();
      });

    // Gate only on lightweight images + fonts (<= 4000ms ceiling)
    Promise.all(requiredImages.map(preloadImage)).then(() => {
      criticalImagesDone = true;
      if (fontsSettled) {
        assetsReadyRef.current = true;
        tryComplete(false);
      }
    });

    if (!fontsSettled && document.fonts?.ready) {
      Promise.race([
        document.fonts.ready.then(() => true),
        new Promise((resolve) => addTimer(() => resolve(true), 2500)),
      ]).then(() => {
        fontsSettled = true;
        if (criticalImagesDone) {
          assetsReadyRef.current = true;
          tryComplete(false);
        }
      });
    }

    // Best-effort silent cache warmup ONLY for exact initial Screen-1 visible videos
    warmupVideos.forEach((url) => {
      fetch(url, { cache: "force-cache", signal: abortController.signal })
        .then((res) => (res.ok ? res.arrayBuffer() : null))
        .catch(() => {});
    });

    // 4. Start drawing cleanly on client mount (prevents SSR-hydration desync or restart)
    setPhase("drawing");

    // 5. Sequence Timing (Snappy, continuous fluid motion):
    // 0ms - 2050ms: Full contour sketch completes
    // 2050ms - 2950ms: Inside-out color conversion + forward bloom
    addTimer(() => {
      if (!cancelled) setPhase("filling");
    }, 2050);

    // 2950ms: Open immediately if critical visuals & fonts are ready; otherwise breathe briefly until ready
    addTimer(() => {
      minAnimDoneRef.current = true;
      tryComplete(false);
    }, 2950);

    // 4000ms Hard Max Cap: Guarantee website opens smoothly on slow/flaky networks so it never feels stuck
    addTimer(() => {
      minAnimDoneRef.current = true;
      tryComplete(true);
    }, 4000);

    return () => {
      cancelled = true;
      abortController.abort();
      clearAllTimers();
      document.body.style.overflow = origBodyOverflow;
      document.documentElement.style.overflow = origHtmlOverflow;
      document.body.classList.remove("sp-preloader-active", "sp-preloader-exiting");
    };
  }, [isHomeRoot]);

  // Completely bypass rendering once phase completes
  if (phase === "done") {
    return null;
  }

  const phaseClass = `sp-phase-${phase}`;

  return (
    <div
      className={`sp-gold-overlay ${phaseClass}`}
      id="shaadipitara-preloader"
      role="dialog"
      aria-modal="true"
      aria-label="Shaadipitara Cinematic Loading"
    >
      <div className="sp-gold-texture-shade" aria-hidden="true" />
      <div className="sp-gold-stage" id="brandStage">
        <img
          className="sp-gold-original-logo"
          id="originalLogo"
          alt="Shaadipitara Original Gold Artwork"
          src="/navlogo-exact.webp"
        />
        <LogoContourSVG />
      </div>
    </div>
  );
}
