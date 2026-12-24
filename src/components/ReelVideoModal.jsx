"use client";

import { forwardRef, useEffect, useImperativeHandle, useRef, useState, useCallback } from "react";
import { createPortal } from "react-dom";
import WorkBgOrnaments, {
  WORKBG_MOBILE_BACKGROUND,
  WORKBG_DESKTOP_BACKGROUND,
} from "@/components/WorkBgOrnaments";

function formatSeconds(sec) {
  if (!Number.isFinite(sec) || sec < 0) return "0:00";
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, "0")}`;
}

const ReelVideoModal = forwardRef(function ReelVideoModal({
  isOpen,
  reel,
  reelsList = [],
  activeIndex = 0,
  categoryLabel = "",
  isMobile = false,
  minimalOnly = false,
  showCaption = false,
  keepAliveVideo = false,
  alwaysUnmutedOnOpen = false,
  sourceRect = null,
  onClose,
  onNavigate,
  onSelectIndex,
}, ref) {
  const videoRef = useRef(null);
  const playerBoxRef = useRef(null);
  const minimalCardRef = useRef(null);
  const thumbRefs = useRef([]);
  const wantsMutedRef = useRef(false);
  const lastVolumeRef = useRef(1);
  const isSeekingRef = useRef(false);
  const isDraggingVolRef = useRef(false);
  const seekBarRef = useRef(null);
  const volTrackRef = useRef(null);

  const [mounted, setMounted] = useState(false);
  const [isPlaying, setIsPlaying] = useState(true);
  const [isMuted, setIsMuted] = useState(false);
  const [volume, setVolume] = useState(1);
  const [showVolumeSlider, setShowVolumeSlider] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isBuffering, setIsBuffering] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [retryKey, setRetryKey] = useState(0);
  const [needsSoundTap, setNeedsSoundTap] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [durationSec, setDurationSec] = useState(0);
  const [tapFeedback, setTapFeedback] = useState(null);

  const directPlayRef = useRef(false);

  // Synchronous unmuted play trigger called directly inside a user tap/click gesture (unlocks iOS Safari & Android audio)
  useImperativeHandle(ref, () => ({
    playWithSound(videoUrl, posterUrl) {
      const vid = videoRef.current;
      if (!vid || !videoUrl) return;
      wantsMutedRef.current = false;
      directPlayRef.current = true;
      setIsMuted(false);
      setVolume(1);
      lastVolumeRef.current = 1;
      setNeedsSoundTap(false);
      setLoadError(false);
      setIsBuffering(true);
      setCurrentTime(0);
      setDurationSec(0);
      try {
        vid.pause();
        vid.muted = false;
        vid.defaultMuted = false;
        vid.volume = 1;
        if (posterUrl) vid.poster = posterUrl;
        vid.src = videoUrl;
        const p = vid.play();
        if (p && typeof p.then === "function") {
          p.then(() => {
            setIsPlaying(true);
            setNeedsSoundTap(false);
          }).catch((err) => {
            // Only fallback to muted when autoplay policy specifically rejects unmuted playback
            if (err?.name === "NotAllowedError") {
              vid.muted = true;
              setIsMuted(true);
              setNeedsSoundTap(true);
              vid.play().then(() => setIsPlaying(true)).catch(() => setIsPlaying(false));
            } else {
              setIsPlaying(false);
            }
          });
        }
      } catch {
        setIsPlaying(false);
      }
    },
    stopVideo() {
      const vid = videoRef.current;
      directPlayRef.current = false;
      if (!vid) return;
      try {
        vid.pause();
        vid.removeAttribute("src");
        vid.removeAttribute("poster");
        vid.load();
      } catch {}
    },
  }), []);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Autoplay immediately with sound; gracefully fallback to muted autoplay + "Tap for sound" pill if policy blocks
  useEffect(() => {
    if (!isOpen || !reel) {
      if (keepAliveVideo && videoRef.current && videoRef.current.hasAttribute("src")) {
        try {
          videoRef.current.pause();
          videoRef.current.removeAttribute("src");
          videoRef.current.removeAttribute("poster");
          videoRef.current.load();
        } catch {}
      }
      directPlayRef.current = false;
      return;
    }
    const vid = videoRef.current;
    if (!vid) return;

    // When opened synchronously via playWithSound(), the exact <video> is already playing unmuted — don't interrupt it
    if (keepAliveVideo && directPlayRef.current && retryKey === 0) {
      directPlayRef.current = false;
      return;
    }

    let cancelled = false;
    setIsBuffering(true);
    setLoadError(false);
    setCurrentTime(0);
    setDurationSec(0);
    setNeedsSoundTap(false);
    if (alwaysUnmutedOnOpen) {
      wantsMutedRef.current = false;
      vid.volume = 1;
      setVolume(1);
    }

    const startPlayback = async () => {
      try {
        vid.muted = wantsMutedRef.current;
        setIsMuted(wantsMutedRef.current);
        await vid.play();
        if (!cancelled) {
          setIsPlaying(true);
          setNeedsSoundTap(false);
        }
      } catch {
        if (cancelled) return;
        try {
          vid.muted = true;
          setIsMuted(true);
          await vid.play();
          if (!cancelled) {
            setIsPlaying(true);
            setNeedsSoundTap(!wantsMutedRef.current);
          }
        } catch {
          if (!cancelled) {
            setIsPlaying(false);
          }
        }
      }
    };

    startPlayback();

    return () => {
      cancelled = true;
      if (vid) {
        try {
          vid.pause();
        } catch { }
      }
    };
  }, [isOpen, reel?.id, retryKey, keepAliveVideo, alwaysUnmutedOnOpen]);

  // Never trap visitors on an infinite buffering spinner on slow or dropped mobile networks
  useEffect(() => {
    if (!isOpen || !reel || !isBuffering || loadError) return;
    const stallTimer = setTimeout(() => {
      setLoadError(true);
      setIsBuffering(false);
    }, 10000);
    return () => clearTimeout(stallTimer);
  }, [isOpen, reel?.id, isBuffering, loadError]);

  const handleRetryVideo = useCallback((e) => {
    if (e) e.stopPropagation();
    setLoadError(false);
    setIsBuffering(true);
    setRetryKey((k) => k + 1);
  }, []);

  const togglePlay = useCallback(() => {
    const vid = videoRef.current;
    if (!vid) return;

    if (needsSoundTap && vid.muted) {
      vid.muted = false;
      wantsMutedRef.current = false;
      setIsMuted(false);
      setNeedsSoundTap(false);
      if (vid.paused) vid.play().catch(() => { });
      return;
    }

    if (vid.paused) {
      vid.play().catch(() => { });
      setIsPlaying(true);
      setTapFeedback("play");
    } else {
      vid.pause();
      setIsPlaying(false);
      setTapFeedback("pause");
    }
    setTimeout(() => setTapFeedback(null), 550);
  }, [needsSoundTap]);

  const toggleMute = useCallback((e) => {
    if (e) e.stopPropagation();
    const vid = videoRef.current;
    if (!vid) return;
    const nextMuted = !vid.muted;
    vid.muted = nextMuted;
    wantsMutedRef.current = nextMuted;
    setIsMuted(nextMuted);
    if (!nextMuted) {
      const restoreVol = lastVolumeRef.current > 0.02 ? lastVolumeRef.current : 1;
      vid.volume = restoreVol;
      setVolume(restoreVol);
      setNeedsSoundTap(false);
    }
  }, []);

  const applyVolumeFromClientY = useCallback((clientY) => {
    const track = volTrackRef.current;
    const vid = videoRef.current;
    if (!track || !vid) return;
    const rect = track.getBoundingClientRect();
    if (rect.height <= 0) return;
    const ratio = Math.max(0, Math.min(1, (rect.bottom - clientY) / rect.height));
    vid.volume = ratio;
    const nowMuted = ratio <= 0.005;
    vid.muted = nowMuted;
    wantsMutedRef.current = nowMuted;
    setIsMuted(nowMuted);
    setVolume(ratio);
    if (!nowMuted) {
      lastVolumeRef.current = ratio;
      setNeedsSoundTap(false);
    }
  }, []);

  const handleVolumePointerDown = useCallback((e) => {
    e.stopPropagation();
    isDraggingVolRef.current = true;
    try { e.currentTarget.setPointerCapture(e.pointerId); } catch {}
    applyVolumeFromClientY(e.clientY);
  }, [applyVolumeFromClientY]);

  const handleVolumePointerMove = useCallback((e) => {
    if (!isDraggingVolRef.current) return;
    e.stopPropagation();
    applyVolumeFromClientY(e.clientY);
  }, [applyVolumeFromClientY]);

  const handleVolumePointerUp = useCallback((e) => {
    if (!isDraggingVolRef.current) return;
    e.stopPropagation();
    isDraggingVolRef.current = false;
    try { e.currentTarget.releasePointerCapture(e.pointerId); } catch {}
  }, []);

  const toggleFullscreen = useCallback(async (e) => {
    if (e) e.stopPropagation();
    const box = playerBoxRef.current;
    const vid = videoRef.current;
    const fsEl =
      document.fullscreenElement ||
      document.webkitFullscreenElement ||
      document.mozFullScreenElement ||
      document.msFullscreenElement;

    try {
      if (fsEl) {
        if (document.exitFullscreen) {
          await document.exitFullscreen();
        } else if (document.webkitExitFullscreen) {
          document.webkitExitFullscreen();
        }
        return;
      }
      if (box?.requestFullscreen) {
        await box.requestFullscreen();
      } else if (box?.webkitRequestFullscreen) {
        box.webkitRequestFullscreen();
      } else if (vid?.webkitEnterFullscreen) {
        vid.webkitEnterFullscreen();
      } else if (vid?.requestFullscreen) {
        await vid.requestFullscreen();
      }
    } catch {
      if (vid?.webkitEnterFullscreen) {
        try {
          vid.webkitEnterFullscreen();
        } catch { }
      }
    }
  }, []);

  useEffect(() => {
    if (!isOpen) {
      setIsFullscreen(false);
      return;
    }
    const vid = videoRef.current;
    const syncFs = () => {
      const fsEl =
        document.fullscreenElement ||
        document.webkitFullscreenElement ||
        document.mozFullScreenElement ||
        document.msFullscreenElement;
      const iosFs = Boolean(vid?.webkitDisplayingFullscreen);
      setIsFullscreen(Boolean(fsEl || iosFs));
    };
    const onWebkitEnd = () => setIsFullscreen(false);

    document.addEventListener("fullscreenchange", syncFs);
    document.addEventListener("webkitfullscreenchange", syncFs);
    vid?.addEventListener?.("webkitbeginfullscreen", syncFs);
    vid?.addEventListener?.("webkitendfullscreen", onWebkitEnd);
    return () => {
      document.removeEventListener("fullscreenchange", syncFs);
      document.removeEventListener("webkitfullscreenchange", syncFs);
      vid?.removeEventListener?.("webkitbeginfullscreen", syncFs);
      vid?.removeEventListener?.("webkitendfullscreen", onWebkitEnd);
    };
  }, [isOpen, reel?.id]);

  const seekToClientX = useCallback((clientX) => {
    const vid = videoRef.current;
    const bar = seekBarRef.current;
    if (!vid || !bar || !Number.isFinite(vid.duration) || vid.duration <= 0) return;
    const rect = bar.getBoundingClientRect();
    if (rect.width <= 0) return;
    const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    vid.currentTime = ratio * vid.duration;
    setCurrentTime(vid.currentTime);
  }, []);

  const handleSeek = useCallback((e) => {
    e.stopPropagation();
    seekToClientX(e.clientX);
  }, [seekToClientX]);

  const handleSeekPointerDown = useCallback((e) => {
    e.stopPropagation();
    isSeekingRef.current = true;
    try { e.currentTarget.setPointerCapture(e.pointerId); } catch {}
    seekToClientX(e.clientX);
  }, [seekToClientX]);

  const handleSeekPointerMove = useCallback((e) => {
    if (!isSeekingRef.current) return;
    e.stopPropagation();
    seekToClientX(e.clientX);
  }, [seekToClientX]);

  const handleSeekPointerUp = useCallback((e) => {
    if (!isSeekingRef.current) return;
    e.stopPropagation();
    isSeekingRef.current = false;
    try { e.currentTarget.releasePointerCapture(e.pointerId); } catch {}
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e) => {
      if (e.key === " " || e.code === "Space") {
        e.preventDefault();
        togglePlay();
      } else if (e.key === "m" || e.key === "M") {
        e.preventDefault();
        toggleMute();
      } else if (e.key === "f" || e.key === "F") {
        e.preventDefault();
        toggleFullscreen();
      } else if (e.key === "Escape" && minimalOnly) {
        onClose?.();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isOpen, togglePlay, toggleMute, toggleFullscreen, minimalOnly, onClose]);

  useEffect(() => {
    if (!isOpen || isMobile || minimalOnly) return;
    const activeThumb = thumbRefs.current[activeIndex];
    if (activeThumb) {
      activeThumb.scrollIntoView({
        behavior: "smooth",
        inline: "center",
        block: "nearest",
      });
    }
  }, [isOpen, activeIndex, isMobile, minimalOnly, reel?.id]);

  // Smooth GPU lift-up from clicked Hero thumbnail rect into the centered minimal modal
  useEffect(() => {
    if (!isOpen || !minimalOnly || !reel) return;
    const el = minimalCardRef.current;
    if (!el || typeof el.animate !== "function") return;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches) return;

    let fromTransform = "translate3d(0, 32px, 0) scale(0.92)";
    if (sourceRect && sourceRect.width > 0 && sourceRect.height > 0) {
      const target = el.getBoundingClientRect();
      if (target.width > 0 && target.height > 0) {
        const dx = sourceRect.left + sourceRect.width * 0.5 - (target.left + target.width * 0.5);
        const dy = sourceRect.top + sourceRect.height * 0.5 - (target.top + target.height * 0.5);
        const sx = Math.max(0.2, Math.min(1, sourceRect.width / target.width));
        const sy = Math.max(0.2, Math.min(1, sourceRect.height / target.height));
        fromTransform = `translate3d(${dx}px, ${dy}px, 0) scale(${sx}, ${sy})`;
      }
    }

    const anim = el.animate(
      [
        { transform: fromTransform, opacity: 0.72 },
        { transform: "translate3d(0, 0, 0) scale(1)", opacity: 1 },
      ],
      {
        duration: 420,
        easing: "cubic-bezier(0.22, 1, 0.36, 1)",
        fill: "both",
      }
    );
    return () => anim.cancel();
  }, [isOpen, minimalOnly, reel?.id, sourceRect]);

  if (!mounted || typeof document === "undefined") {
    return null;
  }
  if ((!isOpen || !reel) && !(keepAliveVideo && minimalOnly)) {
    return null;
  }
  const activeReel = reel || { id: "", title: "", poster: "", videoUrl: "", aspect: "9:16", embedUrl: "" };

  const totalCount = Math.max(reelsList.length, 1);
  const safeIndex = activeIndex >= 0 ? activeIndex : 0;
  const progressPct =
    durationSec > 0 ? Math.min(100, (currentTime / durationSec) * 100) : 0;
  const is16x9 = activeReel.aspect === "16:9";
  const is4x5 = activeReel.aspect === "4:5";
  const description = (activeReel.description || "").trim();
  const titleWords = String(activeReel.title || "").trim().split(/\s+/).filter(Boolean);
  const prevTitleWord = titleWords.length >= 2 ? titleWords[titleWords.length - 2] : "";
  const isPairedSymbol = prevTitleWord === "&" || prevTitleWord === "|" || prevTitleWord.toLowerCase() === "and";
  const accentCount = isPairedSymbol && titleWords.length >= 3 ? 3 : 1;
  const titleLead = titleWords.length > accentCount ? titleWords.slice(0, -accentCount).join(" ") : "";
  const titleAccent = titleWords.length > 0 ? titleWords.slice(-accentCount).join(" ") : activeReel.title;
  const accentMatch = String(titleAccent || "").match(/^([A-Za-z])(.*)$/);
  const accentSwashCap = accentMatch ? accentMatch[1] : "";
  const accentRest = accentMatch ? accentMatch[2] : titleAccent;
  const igHref =
    activeReel.embedUrl || "https://www.instagram.com/shaadi.pitara/";

  const minimalHeightExpr = showCaption
    ? isMobile ? "min(72svh, 580px)" : "min(76svh, 660px)"
    : isMobile ? "min(76svh, 580px)" : "min(82vh, 660px)";

  // Shared portrait video box styles matching expandCardAnimation pixel-for-pixel (zero black pillars)
  const videoBoxStyle = minimalOnly
    ? {
      position: "relative",
      height: minimalHeightExpr,
      width: `calc(${minimalHeightExpr} * 9 / 16)`,
      maxWidth: "88vw",
      aspectRatio: "9 / 16",
      borderRadius: 18,
      overflow: "hidden",
      background: "#0A0203",
      border: "1.5px solid rgba(212,184,150,0.3)",
      boxShadow: "0 32px 90px rgba(0,0,0,0.88)",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
    }
    : isMobile
      ? {
        position: "relative",
        flexShrink: 0,
        zIndex: 10,
        margin: "0 auto",
        height: is16x9
          ? "auto"
          : is4x5
            ? "min(54svh, 455px, calc(var(--sp-shell-w) * 5 / 4))"
            : "min(59svh, 505px, calc(var(--sp-shell-w) * 16 / 9))",
        width: is16x9
          ? "100%"
          : is4x5
            ? "calc(min(54svh, 455px, calc(var(--sp-shell-w) * 5 / 4)) * 4 / 5)"
            : "calc(min(59svh, 505px, calc(var(--sp-shell-w) * 16 / 9)) * 9 / 16)",
        maxWidth: "100%",
        maxHeight: is16x9 ? "48svh" : undefined,
        aspectRatio: is16x9 ? "16 / 9" : is4x5 ? "4 / 5" : "9 / 16",
        borderRadius: 14,
        overflow: "hidden",
        background: "#0A0203",
        border: "1px solid rgba(212,184,150,0.28)",
        boxShadow: "0 18px 46px rgba(0,0,0,0.72)",
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
      }
      : {
        position: "relative",
        flexShrink: 0,
        zIndex: 10,
        width: is16x9
          ? "min(420px, 40vw)"
          : "calc(min(76vh, 620px) * 9 / 16)",
        height: is16x9 ? "auto" : "min(76vh, 620px)",
        aspectRatio: is16x9 ? "16 / 9" : is4x5 ? "4 / 5" : "9 / 16",
        maxHeight: "76vh",
        borderRadius: 16,
        overflow: "hidden",
        background: "#0A0203",
        border: "1px solid rgba(212,184,150,0.22)",
        boxShadow: "0 24px 60px rgba(0,0,0,0.75)",
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
      };

  const renderVideoInner = () => (
    <>
      <video
        ref={videoRef}
        key={keepAliveVideo ? `keepalive-${retryKey}` : `${activeReel.id}-${retryKey}`}
        src={keepAliveVideo ? (isOpen ? activeReel.videoUrl : undefined) : activeReel.videoUrl}
        poster={keepAliveVideo ? (isOpen ? activeReel.poster : undefined) : activeReel.poster}
        muted={isMuted}
        playsInline
        autoPlay={isOpen}
        loop
        preload={isOpen ? "auto" : "none"}
        controls={false}
        controlsList="nodownload noplaybackrate"
        disablePictureInPicture
        onClick={togglePlay}
        onContextMenu={(e) => e.preventDefault()}
        onLoadStart={() => {
          setIsBuffering(true);
          setLoadError(false);
        }}
        onCanPlay={() => {
          setIsBuffering(false);
          setLoadError(false);
        }}
        onPlaying={() => {
          setIsBuffering(false);
          setLoadError(false);
          setIsPlaying(true);
        }}
        onPause={() => setIsPlaying(false)}
        onWaiting={() => setIsBuffering(true)}
        onError={() => {
          setIsBuffering(false);
          setIsPlaying(false);
          setLoadError(true);
        }}
        onLoadedMetadata={(e) => {
          if (Number.isFinite(e.currentTarget.duration)) {
            setDurationSec(e.currentTarget.duration);
          }
        }}
        onTimeUpdate={(e) => {
          setCurrentTime(e.currentTarget.currentTime);
        }}
        style={{
          position: "relative",
          zIndex: 2,
          width: "100%",
          height: "100%",
          objectFit: "cover",
          cursor: "pointer",
          userSelect: "none",
        }}
      />

      {isBuffering && !loadError && (
        <div
          style={{
            position: "absolute",
            inset: 0,
            zIndex: 4,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            pointerEvents: "none",
          }}
        >
          <div
            style={{
              width: 32,
              height: 32,
              borderRadius: "50%",
              border: "2px solid rgba(212,184,150,0.22)",
              borderTopColor: "var(--brand-gold)",
              animation: "spModalSpin 0.8s linear infinite",
            }}
          />
        </div>
      )}

      {loadError && (
        <div
          onClick={(e) => e.stopPropagation()}
          style={{
            position: "absolute",
            inset: 0,
            zIndex: 6,
            background: "rgba(18, 4, 6, 0.84)",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            gap: 12,
            padding: 20,
            textAlign: "center",
          }}
        >
          <p style={{ margin: 0, fontSize: 13, color: "var(--brand-cream)", maxWidth: 220, lineHeight: 1.45 }}>
            Slow connection — reel couldn&apos;t load in time.
          </p>
          <button
            type="button"
            onClick={handleRetryVideo}
            style={{
              padding: "9px 18px",
              borderRadius: 999,
              background: "var(--brand-gold)",
              color: "#1B0406",
              border: "none",
              fontSize: 11,
              fontWeight: 700,
              letterSpacing: "0.08em",
              textTransform: "uppercase",
              cursor: "pointer",
            }}
          >
            Tap to Retry
          </button>
          {activeReel.embedUrl && (
            <a
              href={activeReel.embedUrl}
              target="_blank"
              rel="noopener noreferrer"
              style={{
                fontSize: 11,
                color: "var(--brand-cream)",
                opacity: 0.85,
                textDecoration: "underline",
              }}
            >
              Watch on Instagram
            </a>
          )}
        </div>
      )}

      {!loadError && (tapFeedback || (!isPlaying && !isBuffering)) && (
        <button
          type="button"
          onClick={togglePlay}
          aria-label={isPlaying ? "Pause video" : "Play video"}
          style={{
            position: "absolute",
            zIndex: 5,
            width: 52,
            height: 52,
            borderRadius: "50%",
            background: "rgba(12, 3, 4, 0.74)",
            backdropFilter: "blur(6px)",
            border: "1.5px solid rgba(212,184,150,0.58)",
            color: "var(--brand-cream)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            cursor: "pointer",
          }}
        >
          {!isPlaying || tapFeedback === "pause" ? (
            <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" style={{ marginLeft: 2 }}>
              <polygon points="6 4 20 12 6 20 6 4" />
            </svg>
          ) : (
            <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
              <rect x="6" y="4" width="4" height="16" rx="1" />
              <rect x="14" y="4" width="4" height="16" rx="1" />
            </svg>
          )}
        </button>
      )}

      {needsSoundTap && (
        <button
          type="button"
          onClick={toggleMute}
          style={{
            position: "absolute",
            top: 10,
            left: 10,
            zIndex: 7,
            display: "inline-flex",
            alignItems: "center",
            gap: 6,
            padding: "5px 10px",
            borderRadius: 100,
            background: "rgba(18, 4, 6, 0.86)",
            backdropFilter: "blur(8px)",
            border: "1px solid rgba(212,184,150,0.45)",
            color: "var(--brand-cream)",
            fontFamily: "var(--font-mono)",
            fontSize: 9,
            letterSpacing: "0.1em",
            textTransform: "uppercase",
            cursor: "pointer",
          }}
        >
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="var(--brand-gold)" strokeWidth="2">
            <path d="M11 5L6 9H2v6h4l5 4V5z" />
            <line x1="23" y1="9" x2="17" y2="15" />
            <line x1="17" y1="9" x2="23" y2="15" />
          </svg>
          Tap for sound
        </button>
      )}

      {/* Custom HUD bar: Play/Pause | Scrubber | Mute/Unmute | Fullscreen (NO download) */}
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          bottom: 0,
          zIndex: 6,
          padding: "20px 10px 8px",
          background:
            "linear-gradient(0deg, rgba(10, 2, 3, 0.88) 0%, rgba(10, 2, 3, 0.45) 60%, transparent 100%)",
          display: "flex",
          alignItems: "center",
          gap: isMobile ? 9 : 8,
        }}
      >
        <button
          type="button"
          onClick={togglePlay}
          aria-label={isPlaying ? "Pause" : "Play"}
          style={{
            width: isMobile ? 28 : 26,
            height: isMobile ? 28 : 26,
            borderRadius: "50%",
            background: "rgba(212,184,150,0.14)",
            border: "1px solid rgba(212,184,150,0.3)",
            color: "var(--brand-cream)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            cursor: "pointer",
            flexShrink: 0,
          }}
        >
          {isPlaying ? (
            <svg width="10" height="10" viewBox="0 0 24 24" fill="currentColor">
              <rect x="6" y="4" width="4" height="16" rx="1" />
              <rect x="14" y="4" width="4" height="16" rx="1" />
            </svg>
          ) : (
            <svg width="10" height="10" viewBox="0 0 24 24" fill="currentColor" style={{ marginLeft: 1 }}>
              <polygon points="6 4 20 12 6 20 6 4" />
            </svg>
          )}
        </button>

        <div
          ref={seekBarRef}
          onClick={handleSeek}
          onPointerDown={handleSeekPointerDown}
          onPointerMove={handleSeekPointerMove}
          onPointerUp={handleSeekPointerUp}
          onPointerCancel={handleSeekPointerUp}
          role="slider"
          aria-label="Seek video timeline"
          aria-valuemin={0}
          aria-valuemax={Math.round(durationSec || 0)}
          aria-valuenow={Math.round(currentTime)}
          style={{
            flex: 1,
            height: 22,
            display: "flex",
            alignItems: "center",
            cursor: "pointer",
            touchAction: "none",
            position: "relative",
          }}
        >
          <div
            style={{
              position: "relative",
              width: "100%",
              height: 3.5,
              borderRadius: 4,
              background: "rgba(246,229,203,0.28)",
            }}
          >
            <div
              style={{
                width: `${progressPct}%`,
                height: "100%",
                background: "var(--brand-gold)",
                borderRadius: 4,
                transition: isSeekingRef.current ? "none" : "width 0.08s linear",
              }}
            />
            <div
              aria-hidden="true"
              style={{
                position: "absolute",
                top: "50%",
                left: `${progressPct}%`,
                width: isMobile ? 12 : 11,
                height: isMobile ? 12 : 11,
                borderRadius: "50%",
                background: "#FFFFFF",
                boxShadow: "0 1px 6px rgba(0,0,0,0.65)",
                transform: "translate(-50%, -50%)",
                transition: isSeekingRef.current ? "none" : "left 0.08s linear",
                pointerEvents: "none",
              }}
            />
          </div>
        </div>

        <div
          style={{ position: "relative", display: "flex", alignItems: "center", flexShrink: 0 }}
          onMouseEnter={() => { if (!isMobile) setShowVolumeSlider(true); }}
          onMouseLeave={() => { if (!isDraggingVolRef.current) setShowVolumeSlider(false); }}
        >
          {!isMobile && showVolumeSlider && (
            <div
              onClick={(e) => e.stopPropagation()}
              style={{
                position: "absolute",
                bottom: "calc(100% + 4px)",
                left: "50%",
                transform: "translateX(-50%)",
                width: 34,
                height: 108,
                padding: "12px 0",
                borderRadius: 999,
                background: "rgba(32, 24, 27, 0.92)",
                border: "1px solid rgba(246, 229, 203, 0.22)",
                boxShadow: "0 10px 26px rgba(0, 0, 0, 0.55)",
                backdropFilter: "blur(8px)",
                WebkitBackdropFilter: "blur(8px)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                zIndex: 12,
              }}
            >
              <div
                ref={volTrackRef}
                role="slider"
                aria-label="Volume"
                aria-orientation="vertical"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={Math.round((isMuted ? 0 : volume) * 100)}
                onPointerDown={handleVolumePointerDown}
                onPointerMove={handleVolumePointerMove}
                onPointerUp={handleVolumePointerUp}
                onPointerCancel={handleVolumePointerUp}
                style={{
                  position: "relative",
                  width: 18,
                  height: "100%",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  cursor: "pointer",
                  touchAction: "none",
                }}
              >
                <div
                  style={{
                    position: "relative",
                    width: 4,
                    height: "100%",
                    borderRadius: 999,
                    background: "rgba(255,255,255,0.28)",
                  }}
                >
                  <div
                    style={{
                      position: "absolute",
                      left: 0,
                      right: 0,
                      bottom: 0,
                      height: `${(isMuted ? 0 : volume) * 100}%`,
                      borderRadius: 999,
                      background: "var(--brand-gold)",
                    }}
                  />
                  <div
                    aria-hidden="true"
                    style={{
                      position: "absolute",
                      left: "50%",
                      bottom: `${(isMuted ? 0 : volume) * 100}%`,
                      width: 13,
                      height: 13,
                      borderRadius: "50%",
                      background: "#FFFFFF",
                      boxShadow: "0 1px 6px rgba(0,0,0,0.6)",
                      transform: "translate(-50%, 50%)",
                      pointerEvents: "none",
                    }}
                  />
                </div>
              </div>
            </div>
          )}

          <button
            type="button"
            onClick={toggleMute}
            aria-label={isMuted ? "Unmute sound" : "Mute sound"}
            style={{
              width: isMobile ? 28 : 26,
              height: isMobile ? 28 : 26,
              borderRadius: "50%",
              background: isMuted
                ? "rgba(212,184,150,0.12)"
                : "rgba(212,184,150,0.24)",
              border: "1px solid rgba(212,184,150,0.34)",
              color: isMuted ? "rgba(246,229,203,0.72)" : "var(--brand-gold)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              cursor: "pointer",
              flexShrink: 0,
            }}
          >
            {isMuted ? (
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M11 5L6 9H2v6h4l5 4V5z" />
                <line x1="23" y1="9" x2="17" y2="15" />
                <line x1="17" y1="9" x2="23" y2="15" />
              </svg>
            ) : (
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M11 5L6 9H2v6h4l5 4V5z" />
                <path d="M15.54 8.46a5 5 0 010 7.07" />
                <path d="M19.07 4.93a10 10 0 010 14.14" />
              </svg>
            )}
          </button>
        </div>

        <button
          type="button"
          onClick={toggleFullscreen}
          aria-label={isFullscreen ? "Exit fullscreen" : "Enter fullscreen"}
          style={{
            width: isMobile ? 28 : 26,
            height: isMobile ? 28 : 26,
            borderRadius: "50%",
            background: isFullscreen
              ? "rgba(212,184,150,0.26)"
              : "rgba(212,184,150,0.14)",
            border: "1px solid rgba(212,184,150,0.34)",
            color: isFullscreen ? "var(--brand-gold)" : "var(--brand-cream)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            cursor: "pointer",
            flexShrink: 0,
          }}
        >
          {isFullscreen ? (
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M8 3v3a2 2 0 01-2 2H3m18 0h-3a2 2 0 01-2-2V3m0 18v-3a2 2 0 012-2h3M3 16h3a2 2 0 012 2v3" />
            </svg>
          ) : (
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M8 3H5a2 2 0 00-2 2v3m18 0V5a2 2 0 00-2-2h-3m0 18h3a2 2 0 002-2v-3M3 16v3a2 2 0 002 2h3" />
            </svg>
          )}
        </button>
      </div>
    </>
  );

  // Minimal Pure Video Mode (used by Packages preview & Hero thumbnail click)
  if (minimalOnly) {
    const shortCaption = String(activeReel.title || "")
      .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}]/gu, "")
      .trim();

    return createPortal(
      <div
        onClick={isOpen ? onClose : undefined}
        style={{
          position: "fixed",
          inset: 0,
          zIndex: isOpen ? 999999 : -1,
          background: "rgba(15, 3, 5, 0.85)",
          backdropFilter: isOpen ? "blur(14px)" : "none",
          WebkitBackdropFilter: isOpen ? "blur(14px)" : "none",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          padding: 16,
          touchAction: isOpen ? "none" : "auto",
          opacity: isOpen ? 1 : 0,
          visibility: isOpen ? "visible" : "hidden",
          pointerEvents: isOpen ? "auto" : "none",
          animation: isOpen ? "spBackdropFade 0.28s ease both" : "none",
        }}
        role={isOpen ? "dialog" : undefined}
        aria-modal={isOpen ? "true" : undefined}
        aria-hidden={!isOpen}
        aria-label={isOpen ? `Playing reel: ${activeReel.title}` : undefined}
      >
        <div
          ref={minimalCardRef}
          onClick={(e) => e.stopPropagation()}
          style={{
            position: "relative",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: showCaption ? 12 : 0,
            maxWidth: "min(92vw, 420px)",
            willChange: "transform, opacity",
          }}
        >
          <div style={{ position: "relative" }}>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close reel"
              style={{
                position: "absolute",
                top: 10,
                right: 10,
                zIndex: 20,
                width: 32,
                height: 32,
                borderRadius: "50%",
                background: "rgba(15,3,5,0.72)",
                border: "1px solid rgba(212,184,150,0.45)",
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
            <div
              ref={playerBoxRef}
              className="sp-video-shell"
              style={videoBoxStyle}
            >
              {renderVideoInner()}
            </div>
          </div>
          {showCaption && shortCaption && (
            <p
              style={{
                margin: 0,
                maxWidth: 340,
                textAlign: "center",
                fontFamily: "var(--font-body), Arial, sans-serif",
                fontSize: 13.5,
                fontWeight: 500,
                letterSpacing: "0.04em",
                lineHeight: 1.4,
                color: "rgba(244, 232, 212, 0.94)",
                padding: "0 8px",
              }}
            >
              {shortCaption}
            </p>
          )}
        </div>
        <style dangerouslySetInnerHTML={{ __html: `@keyframes spBackdropFade { from { opacity: 0; } to { opacity: 1; } } @keyframes spModalSpin { to { transform: rotate(360deg); } } .sp-video-shell:fullscreen, .sp-video-shell:-webkit-full-screen { width: 100vw !important; height: 100vh !important; max-width: 100vw !important; max-height: 100vh !important; border-radius: 0 !important; border: none !important; background: #000 !important; } .sp-video-shell:fullscreen video, .sp-video-shell:-webkit-full-screen video { object-fit: contain !important; width: 100% !important; height: 100% !important; }` }} />
      </div>,
      document.body
    );
  }

  // Full Branded Showcase Modal (Desktop + Mobile share /workbg.webp card aesthetic & exact portrait box)
  return createPortal(
    <div
      onClick={onClose}
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 999999,
        background: "rgba(15, 3, 5, 0.82)",
        backdropFilter: "blur(14px)",
        WebkitBackdropFilter: "blur(14px)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: isMobile ? "6px 8px" : "clamp(16px, 3vw, 40px)",
        touchAction: "none",
      }}
      role="dialog"
      aria-modal="true"
      aria-label={`Playing: ${reel.title}`}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          "--sp-shell-w": "calc(min(400px, 95vw) - 28px)",
          display: "flex",
          alignItems: "center",
          gap: isMobile ? 12 : 44,
          width: "100%",
          maxWidth: isMobile ? "min(400px, 95vw)" : 980,
          maxHeight: isMobile ? "calc(100svh - 14px)" : "90vh",
          flexDirection: isMobile ? "column" : "row",
          overflow: "hidden",
          background: isMobile
            ? WORKBG_MOBILE_BACKGROUND
            : WORKBG_DESKTOP_BACKGROUND,
          backdropFilter: "blur(15px)",
          WebkitBackdropFilter: "blur(15px)",
          borderRadius: isMobile ? 18 : 24,
          border: "1.5px solid rgba(212,184,150,0.22)",
          boxShadow: "0 35px 90px rgba(0,0,0,0.88), 0 0 0 1px rgba(212,184,150,0.1)",
          position: "relative",
          padding: isMobile ? "10px 14px 16px" : "36px 42px",
        }}
      >
        {isMobile && <WorkBgOrnaments />}
        {/* Desktop Close */}
        {!isMobile && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            style={{
              position: "absolute",
              top: 18,
              right: 18,
              zIndex: 50,
              width: 38,
              height: 38,
              borderRadius: "50%",
              background: "rgba(212,184,150,0.08)",
              border: "1px solid rgba(212,184,150,0.22)",
              color: "var(--brand-cream)",
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              transition: "all 0.25s ease",
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.background = "rgba(212,184,150,0.22)";
              e.currentTarget.style.transform = "scale(1.06)";
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = "rgba(212,184,150,0.08)";
              e.currentTarget.style.transform = "scale(1)";
            }}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
              <path d="M18 6L6 18M6 6l12 12" />
            </svg>
          </button>
        )}

        {/* Mobile Header (NO year, NO duration) */}
        {isMobile && (
          <div
            style={{
              width: "100%",
              flexShrink: 0,
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              padding: "2px 0 6px",
              borderBottom: "1px solid rgba(212,184,150,0.14)",
              zIndex: 20,
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 7, minWidth: 0 }}>
              {reel.isStory && (
                <span
                  style={{
                    width: 6,
                    height: 6,
                    borderRadius: "50%",
                    background: "#E8C58E",
                    boxShadow: "0 0 8px rgba(232,197,142,0.8)",
                    flexShrink: 0,
                  }}
                />
              )}
              <span
                style={{
                  fontFamily: "var(--font-mono)",
                  fontSize: 9,
                  letterSpacing: "0.18em",
                  color: "var(--brand-gold)",
                  textTransform: "uppercase",
                  whiteSpace: "nowrap",
                }}
              >
                {categoryLabel}
              </span>
              <span style={{ color: "rgba(212,184,150,0.35)", fontSize: 9 }}>·</span>
              <span
                style={{
                  fontFamily: "var(--font-mono)",
                  fontSize: 9,
                  color: "rgba(212,184,150,0.75)",
                  letterSpacing: "0.08em",
                }}
              >
                {String(safeIndex + 1).padStart(2, "0")}/{String(totalCount).padStart(2, "0")}
              </span>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close modal"
              style={{
                width: 28,
                height: 28,
                borderRadius: "50%",
                background: "rgba(212,184,150,0.14)",
                border: "1px solid rgba(212,184,150,0.34)",
                color: "var(--brand-cream)",
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                flexShrink: 0,
              }}
            >
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5}>
                <path d="M18 6L6 18M6 6l12 12" />
              </svg>
            </button>
          </div>
        )}

        {/* Exact-aspect Video Player Container (Mobile has Left/Right side Prev/Next arrows flanking video) */}
        {isMobile ? (
          <div
            style={{
              position: "relative",
              width: "100%",
              flexShrink: 0,
              zIndex: 10,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            {totalCount > 1 &&
              [-1, 1].map((dir) => (
                <button
                  key={dir}
                  type="button"
                  onClick={() => onNavigate(dir)}
                  aria-label={dir < 0 ? "Previous reel" : "Next reel"}
                  style={{
                    position: "absolute",
                    left: dir < 0 ? -4 : "auto",
                    right: dir > 0 ? -4 : "auto",
                    top: "50%",
                    transform: "translateY(-50%)",
                    zIndex: 20,
                    width: 32,
                    height: 32,
                    borderRadius: "50%",
                    background: "rgba(18, 4, 6, 0.78)",
                    backdropFilter: "blur(8px)",
                    WebkitBackdropFilter: "blur(8px)",
                    border: "1px solid rgba(212,184,150,0.42)",
                    color: "var(--brand-cream)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    cursor: "pointer",
                    boxShadow: "0 4px 16px rgba(0,0,0,0.5)",
                  }}
                >
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2}>
                    <path d={dir < 0 ? "M15 18l-6-6 6-6" : "M9 18l6-6-6-6"} />
                  </svg>
                </button>
              ))}
            <div ref={playerBoxRef} className="sp-video-shell" style={videoBoxStyle}>{renderVideoInner()}</div>
          </div>
        ) : (
          <div ref={playerBoxRef} className="sp-video-shell" style={videoBoxStyle}>{renderVideoInner()}</div>
        )}

        {/* Info & Editorial Description + Tagged Handles */}
        <div
          style={{
            flex: isMobile ? "0 1 auto" : 1,
            minWidth: 0,
            maxHeight: isMobile ? "none" : "80vh",
            overflowY: isMobile ? "visible" : "auto",
            display: "flex",
            flexDirection: "column",
            padding: isMobile ? "4px 2px 0" : "4px 6px 4px 0",
            width: "100%",
            position: "relative",
            zIndex: 10,
          }}
        >
          {!isMobile && (
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 10,
                marginBottom: 14,
                flexWrap: "wrap",
              }}
            >
              <span
                style={{
                  fontFamily: "var(--font-mono)",
                  fontSize: 10,
                  letterSpacing: "0.28em",
                  color: "rgba(212,184,150,0.48)",
                  textTransform: "uppercase",
                }}
              >
                {String(safeIndex + 1).padStart(2, "0")} / {String(totalCount).padStart(2, "0")}
              </span>
              {reel.isStory && (
                <span
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 6,
                    fontFamily: "var(--font-mono)",
                    fontSize: 9,
                    letterSpacing: "0.18em",
                    color: "#FFE3B3",
                    textTransform: "uppercase",
                  }}
                >
                  <span
                    style={{
                      width: 6,
                      height: 6,
                      borderRadius: "50%",
                      background: "#E8C58E",
                      boxShadow: "0 0 8px rgba(232,197,142,0.8)",
                    }}
                  />
                  Real-Time Coverage
                </span>
              )}
            </div>
          )}

          {!isMobile && (
            <div
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 8,
                marginBottom: 14,
                padding: "5px 14px",
                background: "rgba(212,184,150,0.07)",
                border: "1px solid rgba(212,184,150,0.18)",
                borderRadius: 100,
                alignSelf: "flex-start",
              }}
            >
              <div style={{ width: 5, height: 5, borderRadius: "50%", background: "var(--brand-gold)" }} />
              <span
                style={{
                  fontFamily: "var(--font-mono)",
                  fontSize: 10,
                  letterSpacing: "0.2em",
                  textTransform: "uppercase",
                  color: "var(--brand-gold)",
                }}
              >
                {categoryLabel}
              </span>
            </div>
          )}

          {/* High-contrast editorial Didone italic typography with native OpenType swash capitals */}
          <h2
            className="sp-reel-title"
            style={{
              fontFamily: "'Bodoni Moda', 'SP Display Swash', Georgia, serif",
              fontOpticalSizing: "auto",
              fontStyle: "italic",
              color: "var(--brand-cream)",
              textShadow: "0 2px 10px rgba(0,0,0,0.45)",
              margin: isMobile ? "4px 0 10px" : "0 0 14px",
              position: "relative",
              maxWidth: "100%",
              ...(isMobile
                ? {
                  fontSize: String(reel.title || "").length > 24
                    ? "clamp(21px, 5.5vw, 25px)"
                    : "clamp(23px, 6.2vw, 28px)",
                  fontWeight: 500,
                  lineHeight: 1.1,
                  letterSpacing: "-0.02em",
                  whiteSpace: "normal",
                }
                : {
                  fontWeight: 400,
                  lineHeight: 1.0,
                  letterSpacing: "-0.02em",
                }),
            }}
          >
            {isMobile ? (
              <span style={{ display: "inline" }}>
                {titleLead && <span style={{ fontWeight: 400 }}>{titleLead} </span>}
                <span style={{ fontWeight: 500 }}>
                  {accentSwashCap && (
                    <span className="sp-swash-cap">{accentSwashCap}</span>
                  )}
                  {accentRest}
                </span>
              </span>
            ) : (
              <>
                {titleLead && (
                  <span
                    style={{
                      display: "block",
                      fontSize: "clamp(30px, 3vw, 38px)",
                      fontWeight: 400,
                      lineHeight: 1.06,
                    }}
                  >
                    {titleLead}
                  </span>
                )}
                <span
                  style={{
                    display: "inline-block",
                    fontSize: "clamp(42px, 4.3vw, 56px)",
                    fontWeight: 500,
                    lineHeight: 1.02,
                  }}
                >
                  {accentSwashCap && (
                    <span className="sp-swash-cap">{accentSwashCap}</span>
                  )}
                  {accentRest}
                </span>
              </>
            )}
          </h2>

          {isMobile ? (
            <div
              style={{
                width: 30,
                height: 1.5,
                background: "rgba(246, 229, 203, 0.72)",
                marginBottom: 10,
                borderRadius: 2,
              }}
            />
          ) : (
            <div
              style={{
                width: "100%",
                height: 1,
                background: "rgba(212,184,150,0.12)",
                marginBottom: 14,
              }}
            />
          )}

          {/* Warm editorial description (mobile includes inline Instagram pill cleanly at the end) */}
          {(description || isMobile) && (
            <div
              className="sp-caption-scroll"
              style={{
                maxHeight: isMobile ? 104 : 144,
                overflowY: "auto",
                touchAction: "pan-y",
                WebkitOverflowScrolling: "touch",
                paddingRight: 4,
                marginBottom: isMobile ? 2 : 18,
              }}
            >
              <p
                style={{
                  fontFamily: "var(--font-body)",
                  fontSize: isMobile ? 13 : 16,
                  lineHeight: isMobile ? 1.54 : 1.58,
                  color: "rgba(246,229,203,0.92)",
                  margin: 0,
                }}
              >
                {description}
                {isMobile && (
                  <a
                    href={igHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: 5,
                      verticalAlign: "middle",
                      marginLeft: description ? 8 : 0,
                      marginTop: 1,
                      padding: "3.5px 10px",
                      borderRadius: 9999,
                      background: "linear-gradient(135deg, #F6E5CB 0%, #EAD3B0 100%)",
                      border: "1px solid rgba(246,229,203,0.92)",
                      color: "#3A0B0E",
                      fontSize: 8.5,
                      fontWeight: 600,
                      fontFamily: "var(--font-mono)",
                      letterSpacing: "0.09em",
                      textTransform: "uppercase",
                      textDecoration: "none",
                      whiteSpace: "nowrap",
                      lineHeight: 1.2,
                      boxShadow: "0 4px 12px rgba(0,0,0,0.32)",
                    }}
                  >
                    <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" style={{ flexShrink: 0 }}>
                      <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
                      <path d="M16 11.37A4 4 0 1112.63 8 4 4 0 0116 11.37z" />
                      <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
                    </svg>
                    {reel.isStory ? "Follow @shaadi.pitara" : "Watch on Instagram"}
                    <svg width="8" height="8" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2} style={{ flexShrink: 0 }}>
                      <path d="M18 13v6a2 2 0 01-2 2H5a2 2 0 01-2-2V8a2 2 0 012-2h6M15 3h6v6M10 14L21 3" />
                    </svg>
                  </a>
                )}
              </p>
            </div>
          )}

          {/* Horizontal Reel Thumbnail Navigation + CTA on Desktop (mobile uses inline pill above) */}
          {!isMobile && (
            <>
              {reelsList.length > 1 && (
                <div
                  aria-label="Reel carousel navigation"
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 12,
                    width: "100%",
                    marginBottom: 16,
                  }}
                >
                  <button
                    type="button"
                    onClick={() => onNavigate(-1)}
                    aria-label="Previous reel"
                    style={{
                      width: 38,
                      height: 38,
                      borderRadius: "50%",
                      background: "rgba(212,184,150,0.08)",
                      border: "1px solid rgba(212,184,150,0.26)",
                      color: "var(--brand-cream)",
                      cursor: "pointer",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      flexShrink: 0,
                      transition: "all 0.22s ease",
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.background = "rgba(212,184,150,0.22)";
                      e.currentTarget.style.borderColor = "rgba(212,184,150,0.6)";
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.background = "rgba(212,184,150,0.08)";
                      e.currentTarget.style.borderColor = "rgba(212,184,150,0.26)";
                    }}
                  >
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                      <path d="M19 12H5M12 19l-7-7 7-7" />
                    </svg>
                  </button>

                  <div
                    className="sp-thumb-strip"
                    style={{
                      flex: 1,
                      minWidth: 0,
                      display: "flex",
                      alignItems: "center",
                      gap: 10,
                      overflowX: "auto",
                      padding: "4px 2px",
                      scrollbarWidth: "none",
                      msOverflowStyle: "none",
                    }}
                  >
                    {reelsList.map((item, idx) => {
                      const isActiveThumb = idx === safeIndex;
                      return (
                        <button
                          key={item.id || idx}
                          ref={(node) => {
                            thumbRefs.current[idx] = node;
                          }}
                          type="button"
                          onClick={() => {
                            if (idx === safeIndex) return;
                            if (onSelectIndex) {
                              onSelectIndex(idx);
                            } else {
                              onNavigate?.(idx - safeIndex);
                            }
                          }}
                          aria-label={`Play ${item.title}`}
                          aria-current={isActiveThumb ? "true" : undefined}
                          style={{
                            position: "relative",
                            width: 60,
                            height: 76,
                            borderRadius: 10,
                            overflow: "hidden",
                            padding: 0,
                            flexShrink: 0,
                            cursor: "pointer",
                            background: "#160406",
                            border: isActiveThumb
                              ? "1.5px solid #F6E5CB"
                              : "1px solid rgba(212,184,150,0.22)",
                            boxShadow: isActiveThumb
                              ? "0 0 0 1px rgba(246,229,203,0.45), 0 8px 18px rgba(0,0,0,0.55)"
                              : "none",
                            opacity: isActiveThumb ? 1 : 0.72,
                            transform: isActiveThumb ? "translateY(-1px)" : "none",
                            transition: "all 0.22s ease",
                          }}
                          onMouseEnter={(e) => {
                            if (!isActiveThumb) {
                              e.currentTarget.style.opacity = "0.95";
                              e.currentTarget.style.borderColor = "rgba(212,184,150,0.52)";
                            }
                          }}
                          onMouseLeave={(e) => {
                            if (!isActiveThumb) {
                              e.currentTarget.style.opacity = "0.72";
                              e.currentTarget.style.borderColor = "rgba(212,184,150,0.22)";
                            }
                          }}
                        >
                          <img
                            src={item.poster}
                            alt={item.title}
                            loading="lazy"
                            decoding="async"
                            style={{
                              width: "100%",
                              height: "100%",
                              objectFit: "cover",
                              display: "block",
                              pointerEvents: "none",
                            }}
                          />
                          {isActiveThumb && (
                            <span
                              aria-hidden="true"
                              style={{
                                position: "absolute",
                                inset: 0,
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "center",
                                background: "rgba(26,5,7,0.28)",
                              }}
                            >
                              <span
                                style={{
                                  width: 24,
                                  height: 24,
                                  borderRadius: "50%",
                                  background: "rgba(246,229,203,0.92)",
                                  color: "#3A0B0E",
                                  display: "flex",
                                  alignItems: "center",
                                  justifyContent: "center",
                                  boxShadow: "0 2px 8px rgba(0,0,0,0.45)",
                                }}
                              >
                                <svg width="9" height="9" viewBox="0 0 24 24" fill="currentColor" style={{ marginLeft: 1 }}>
                                  <polygon points="6 4 20 12 6 20 6 4" />
                                </svg>
                              </span>
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>

                  <button
                    type="button"
                    onClick={() => onNavigate(1)}
                    aria-label="Next reel"
                    style={{
                      width: 38,
                      height: 38,
                      borderRadius: "50%",
                      background: "rgba(212,184,150,0.08)",
                      border: "1px solid rgba(212,184,150,0.26)",
                      color: "var(--brand-cream)",
                      cursor: "pointer",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      flexShrink: 0,
                      transition: "all 0.22s ease",
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.background = "rgba(212,184,150,0.22)";
                      e.currentTarget.style.borderColor = "rgba(212,184,150,0.6)";
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.background = "rgba(212,184,150,0.08)";
                      e.currentTarget.style.borderColor = "rgba(212,184,150,0.26)";
                    }}
                  >
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                      <path d="M5 12h14M12 5l7 7-7 7" />
                    </svg>
                  </button>
                </div>
              )}

              <a
                href={igHref}
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  marginTop: 4,
                  padding: "11px 18px",
                  borderRadius: 4,
                  background: "rgba(212,184,150,0.1)",
                  border: "1px solid rgba(212,184,150,0.28)",
                  color: "var(--brand-gold)",
                  fontSize: 11.5,
                  fontFamily: "var(--font-mono)",
                  letterSpacing: "0.14em",
                  textTransform: "uppercase",
                  textDecoration: "none",
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 8,
                  transition: "all 0.25s ease",
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.background = "rgba(212,184,150,0.2)";
                  e.currentTarget.style.borderColor = "rgba(212,184,150,0.55)";
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.background = "rgba(212,184,150,0.1)";
                  e.currentTarget.style.borderColor = "rgba(212,184,150,0.28)";
                }}
              >
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9">
                  <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
                  <path d="M16 11.37A4 4 0 1112.63 8 4 4 0 0116 11.37z" />
                  <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
                </svg>
                {reel.isStory ? "Follow @shaadi.pitara" : "Watch on Instagram"}
                <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                  <path d="M18 13v6a2 2 0 01-2 2H5a2 2 0 01-2-2V8a2 2 0 012-2h6M15 3h6v6M10 14L21 3" />
                </svg>
              </a>
            </>
          )}
        </div>
      </div>

      <style dangerouslySetInnerHTML={{
        __html: `
        @keyframes spModalSpin {
          to { transform: rotate(360deg); }
        }
        .sp-video-shell:fullscreen,
        .sp-video-shell:-webkit-full-screen {
          width: 100vw !important;
          height: 100vh !important;
          max-width: 100vw !important;
          max-height: 100vh !important;
          border-radius: 0 !important;
          border: none !important;
          background: #000 !important;
        }
        .sp-video-shell:fullscreen video,
        .sp-video-shell:-webkit-full-screen video {
          object-fit: contain !important;
          width: 100% !important;
          height: 100% !important;
        }
        .sp-swash-cap {
          font-family: 'SP Display Swash', 'Bodoni Moda', Georgia, serif;
          font-style: italic;
          font-weight: 500;
          font-feature-settings: "swsh" 1, "liga" 1, "kern" 1;
          font-variant-alternates: swash(1);
          font-size: 1.13em;
          padding-right: 0.04em;
          display: inline-block;
          line-height: 0.9;
        }
        .sp-thumb-strip::-webkit-scrollbar {
          display: none;
        }
        .sp-caption-scroll::-webkit-scrollbar {
          width: 4px;
        }
        .sp-caption-scroll::-webkit-scrollbar-thumb {
          background: rgba(212,184,150,0.28);
          border-radius: 4px;
        }
      ` }} />
    </div>,
    document.body
  );
});

export default ReelVideoModal;
