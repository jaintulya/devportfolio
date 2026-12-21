"use client";
import { useState, useRef, useEffect, useCallback, useMemo } from "react";
import Link from "next/link";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import {
  reelData,
  reelCategories,
  liveStories,
  getActiveWorksReels,
  getWorksEpoch,
} from "@/lib/reelData";
import { lenisRef } from "@/components/SmoothScroll";
import { expandCardToModal } from "@/lib/expandCardAnimation";
import ReelVideoModal from "@/components/ReelVideoModal";

gsap.registerPlugin(ScrollTrigger);

function formatCategoryHeading(cat) {
  if (cat.isStory) return cat.label;
  return cat.id === "moment" ? "Moment Reels" : `${cat.label} Reels`;
}

function DesktopDraggableRow({ cat, catReels, openModal, onCardClick }) {
  const rowRef = useRef(null);
  const isDown = useRef(false);
  const startX = useRef(0);
  const scrollLeft = useRef(0);
  const [isDragging, setIsDragging] = useState(false);
  const dragDistance = useRef(0);

  const handleMouseDown = (e) => {
    if (e.button !== 0 || !rowRef.current) return;
    isDown.current = true;
    dragDistance.current = 0;
    startX.current = e.pageX - rowRef.current.offsetLeft;
    scrollLeft.current = rowRef.current.scrollLeft;

    const onMouseMove = (moveEvent) => {
      if (!isDown.current || !rowRef.current) return;
      const x = moveEvent.pageX - rowRef.current.offsetLeft;
      const walk = (x - startX.current) * 1.35;
      dragDistance.current = Math.abs(walk);
      if (Math.abs(walk) > 4) {
        setIsDragging(true);
        rowRef.current.scrollLeft = scrollLeft.current - walk;
      }
    };

    const onMouseUp = () => {
      isDown.current = false;
      window.removeEventListener("mousemove", onMouseMove);
      window.removeEventListener("mouseup", onMouseUp);
      setTimeout(() => {
        setIsDragging(false);
        dragDistance.current = 0;
      }, 60);
    };

    window.addEventListener("mousemove", onMouseMove);
    window.addEventListener("mouseup", onMouseUp);
  };

  const handleCardClick = (cardEl, item) => {
    if (dragDistance.current > 5) return;
    if (onCardClick) {
      onCardClick(cardEl, item);
    } else {
      openModal(item);
    }
  };

  const scrollByAmount = (direction) => {
    if (rowRef.current) {
      const scrollAmt = rowRef.current.clientWidth * 0.72;
      rowRef.current.scrollBy({ left: direction * scrollAmt, behavior: "smooth" });
    }
  };

  return (
    <div id={`cat-${cat.id}`} data-cat-id={cat.id} data-cat-label={formatCategoryHeading(cat)}>
      {/* Header */}
      <div style={{ display: "flex", alignItems: "center", gap: 16, marginBottom: 20, padding: "0 clamp(16px, 4vw, 48px)" }}>
        <h3 style={{
          fontFamily: "'Playfair Display', Georgia, serif",
          fontWeight: 400,
          fontStyle: "italic",
          letterSpacing: "0.02em",
          fontSize: "clamp(24px, 2.6vw, 31px)",
          margin: 0,
          color: "rgba(246, 229, 203, 0.9)",
        }}>
          {formatCategoryHeading(cat)}
        </h3>
        <div style={{ flex: 1, height: 1, background: "linear-gradient(90deg, rgba(212,184,150,0.22) 0%, transparent 100%)" }} />
        
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          {catReels.length > 4 && (
            <span style={{ fontFamily: "var(--font-mono)", fontSize: 10, color: "rgba(212,184,150,0.45)", letterSpacing: "0.12em", textTransform: "uppercase" }}>
              Drag to view all
            </span>
          )}
          {catReels.length > 4 && (
            <div style={{ display: "flex", gap: 6, marginLeft: 6 }}>
              <button
                type="button"
                onClick={() => scrollByAmount(-1)}
                aria-label="Previous reels"
                style={{
                  width: 32, height: 32, borderRadius: "50%",
                  background: "rgba(212,184,150,0.06)", border: "1px solid rgba(212,184,150,0.2)",
                  color: "var(--brand-cream)", display: "flex", alignItems: "center", justifyContent: "center",
                  cursor: "pointer", transition: "all 0.2s ease",
                }}
                onMouseEnter={(e) => { e.currentTarget.style.background = "rgba(212,184,150,0.18)"; e.currentTarget.style.borderColor = "var(--brand-gold)"; }}
                onMouseLeave={(e) => { e.currentTarget.style.background = "rgba(212,184,150,0.06)"; e.currentTarget.style.borderColor = "rgba(212,184,150,0.2)"; }}
              >
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                  <path d="M15 18l-6-6 6-6" />
                </svg>
              </button>
              <button
                type="button"
                onClick={() => scrollByAmount(1)}
                aria-label="Next reels"
                style={{
                  width: 32, height: 32, borderRadius: "50%",
                  background: "rgba(212,184,150,0.06)", border: "1px solid rgba(212,184,150,0.2)",
                  color: "var(--brand-cream)", display: "flex", alignItems: "center", justifyContent: "center",
                  cursor: "pointer", transition: "all 0.2s ease",
                }}
                onMouseEnter={(e) => { e.currentTarget.style.background = "rgba(212,184,150,0.18)"; e.currentTarget.style.borderColor = "var(--brand-gold)"; }}
                onMouseLeave={(e) => { e.currentTarget.style.background = "rgba(212,184,150,0.06)"; e.currentTarget.style.borderColor = "rgba(212,184,150,0.2)"; }}
              >
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                  <path d="M9 18l6-6-6-6" />
                </svg>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Drag Strip Container */}
      <div
        ref={rowRef}
        onMouseDown={handleMouseDown}
        className="reel-drag-strip"
        style={{
          display: "flex",
          gap: 20,
          overflowX: "auto",
          overflowY: "hidden",
          padding: "8px clamp(16px, 4vw, 48px) 24px",
          scrollbarWidth: "none",
          msOverflowStyle: "none",
          WebkitOverflowScrolling: "touch",
          cursor: isDragging ? "grabbing" : "grab",
          userSelect: "none",
          WebkitUserSelect: "none",
        }}
      >
        <style>{`.reel-drag-strip::-webkit-scrollbar { display: none; }`}</style>
        {catReels.map((item) => (
          <article
            key={item.id}
            className="work-card"
            onClick={(e) => handleCardClick(e.currentTarget, item)}
            role="button"
            tabIndex={0}
            aria-label={`Watch ${item.title}`}
            onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); handleCardClick(e.currentTarget, item); } }}
            style={{
              flex: "0 0 calc((100% - 60px) / 4)",
              minWidth: 240,
              maxWidth: 285,
              position: "relative",
              aspectRatio: "9/16",
              borderRadius: 12,
              overflow: "hidden",
              cursor: isDragging ? "grabbing" : "pointer",
              background: "var(--brand-maroon-dark)",
              border: cat.isStory
                ? "1px solid rgba(212,184,150,0.34)"
                : "1px solid rgba(212,184,150,0.12)",
              transition: isDragging ? "none" : "transform 0.5s cubic-bezier(0.23,1,0.32,1), border-color 0.5s ease",
            }}
            onMouseEnter={(e) => {
              if (isDragging) return;
              e.currentTarget.style.transform = "scale(1.02)";
              e.currentTarget.style.borderColor = "rgba(212,184,150,0.35)";
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.transform = "scale(1)";
              e.currentTarget.style.borderColor = "rgba(212,184,150,0.12)";
            }}
          >
            <img
              src={item.poster}
              alt={`${item.title} — ${item.category} wedding reel for ${item.couple} (${item.location}) by Shaadi Pitara`}
              loading="lazy"
              decoding="async"
              draggable={false}
              style={{
                width: "100%", height: "100%",
                objectFit: "cover",
                pointerEvents: "none",
                userSelect: "none",
                WebkitUserDrag: "none",
                transition: "transform 0.7s cubic-bezier(0.23,1,0.32,1)",
              }}
            />
            
            {/* Top-left Live Story pill */}
            {item.isStory && (
              <div style={{
                position: "absolute", top: 14, left: 14, zIndex: 5, pointerEvents: "none",
                display: "inline-flex", alignItems: "center", gap: 5,
                padding: "4px 9px", borderRadius: 4,
                background: "rgba(26,5,7,0.78)", backdropFilter: "blur(6px)",
                border: "1px solid rgba(232,197,142,0.45)",
                fontFamily: "var(--font-mono)", fontSize: 9, letterSpacing: "0.14em",
                textTransform: "uppercase", color: "#FFE3B3",
              }}>
                <span style={{ width: 5, height: 5, borderRadius: "50%", background: "#E8C58E" }} />
                Live Story
              </div>
            )}

            {/* Centered Play Triangle Button */}
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                if (dragDistance.current > 5) return;
                const card = e.currentTarget.closest(".work-card");
                handleCardClick(card, item);
              }}
              aria-label={`Play ${item.title}`}
              style={{
                position: "absolute",
                top: "50%",
                left: "50%",
                transform: "translate(-50%, -50%)",
                width: 52,
                height: 52,
                borderRadius: "50%",
                background: "rgba(10, 2, 3, 0.65)",
                border: "1.5px solid rgba(212, 184, 150, 0.7)",
                backdropFilter: "blur(8px)",
                WebkitBackdropFilter: "blur(8px)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                zIndex: 6,
                cursor: "pointer",
                transition: "transform 0.3s ease, border-color 0.3s ease, background 0.3s ease",
              }}
              className="card-play-btn"
              onMouseEnter={(e) => { e.currentTarget.style.transform = "translate(-50%, -50%) scale(1.1)"; }}
              onMouseLeave={(e) => { e.currentTarget.style.transform = "translate(-50%, -50%) scale(1)"; }}
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="var(--brand-cream)" style={{ marginLeft: 2 }}>
                <polygon points="6 3 20 12 6 21 6 3" />
              </svg>
            </button>

            {/* Title + category — matches ReelShowcase home card style */}
            <div
              aria-hidden="true"
              style={{
                position: "absolute",
                inset: 0,
                zIndex: 3,
                pointerEvents: "none",
                background:
                  "linear-gradient(to top, rgba(14,2,4,0.96) 0%, rgba(14,2,4,0.75) 28%, rgba(14,2,4,0.25) 55%, transparent 75%)",
              }}
            />
            <div style={{
              position: "absolute", bottom: 0, left: 0, right: 0,
              padding: "0 16px 14px", zIndex: 4, pointerEvents: "none",
            }}>
              <div style={{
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
              }}>
                {item.title}
              </div>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                <span style={{
                  fontFamily: "var(--font-mono)",
                  fontSize: 9.5,
                  letterSpacing: "0.22em",
                  textTransform: "uppercase",
                  color: "#F5C87A",
                  fontWeight: 600,
                  textShadow: "0 1px 4px rgba(0,0,0,0.85)",
                }}>
                  {cat.isStory ? "Story" : cat.label}
                </span>
              </div>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}

export default function WorkPage() {
  const [activeWorksReels, setActiveWorksReels] = useState(reelData);
  const [activeReel, setActiveReel] = useState(null);
  const [activeReelIndex, setActiveReelIndex] = useState(0);
  const [activeModalList, setActiveModalList] = useState(reelData);
  const [modalOpen, setModalOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const secRef = useRef(null);

  const orderedReels = useMemo(
    () =>
      reelCategories.flatMap((cat) =>
        activeWorksReels.filter((r) => r.category === cat.id)
      ),
    [activeWorksReels]
  );

  useEffect(() => {
    setMounted(true);
    setActiveWorksReels(getActiveWorksReels(getWorksEpoch()));
    const handleResize = () => setIsMobile(window.innerWidth < 768);
    handleResize();
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  // Scroll to top on page mount
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
    if (lenisRef.current) {
      lenisRef.current.scrollTo(0, { immediate: true });
    }
  }, []);

  // Keep browser tab title as Our Works
  useEffect(() => {
    document.title = "Our Works — Shaadi Pitara | Cinematic Wedding Reels & Live Stories";
  }, []);

  const isExpandingRef = useRef(false);
  const touchStartPos = useRef({ x: 0, y: 0 });
  const touchMovedRef = useRef(false);

  const openModal = useCallback(
    (reel, customList) => {
      const list = customList || orderedReels;
      const idx = list.findIndex((r) => r.id === reel.id);
      setActiveModalList(list);
      setActiveReelIndex(idx >= 0 ? idx : 0);
      setActiveReel(reel);
      setModalOpen(true);
      document.documentElement.style.overflow = "hidden";
      document.body.style.overflow = "hidden";
      document.body.style.touchAction = "none";
      document.body.classList.add("hide-navbar");
      if (typeof window !== "undefined") window.__lenis?.stop();
      lenisRef.current?.stop();
    },
    [orderedReels]
  );

  const expandCardAndOpenModal = useCallback(
    (cardElement, reel, customList) => {
      if (!reel) return;
      const list = customList || orderedReels;
      const realIndex = Math.max(0, list.findIndex((r) => r.id === reel.id));
      if (!cardElement || isExpandingRef.current) {
        openModal(reel, list);
        return;
      }

      isExpandingRef.current = true;
      const catLabel = reel.isStory
        ? "Live Story"
        : reelCategories.find((c) => c.id === reel.category)?.label || reel.category;

      expandCardToModal({
        cardElement,
        reel,
        reels: list,
        index: realIndex,
        totalCount: list.length,
        categoryLabel: catLabel,
        onComplete: () => {
          isExpandingRef.current = false;
          openModal(reel, list);
        },
      });
    },
    [orderedReels, openModal]
  );

  const navigateModal = useCallback(
    (dir) => {
      if (!activeModalList.length) return;
      const next = (activeReelIndex + dir + activeModalList.length) % activeModalList.length;
      setActiveReelIndex(next);
      setActiveReel(activeModalList[next]);
    },
    [activeReelIndex, activeModalList]
  );

  const selectModalIndex = useCallback(
    (idx) => {
      if (idx < 0 || idx >= activeModalList.length) return;
      setActiveReelIndex(idx);
      setActiveReel(activeModalList[idx]);
    },
    [activeModalList]
  );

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

  // Entrance animations — run once cards are mounted; batch ScrollTriggers so cards never stall invisible
  useEffect(() => {
    if (!mounted || isMobile) return;
    const ctx = gsap.context(() => {
      const cards = gsap.utils.toArray(".work-card");
      if (!cards.length) return;
      gsap.set(cards, { y: 24, opacity: 0 });
      const revealBatch = (batch) => {
        gsap.to(batch, {
          y: 0,
          opacity: 1,
          duration: 0.65,
          ease: "power3.out",
          stagger: 0.04,
          overwrite: true,
          clearProps: "transform",
        });
      };
      ScrollTrigger.batch(cards, {
        start: "top 94%",
        once: true,
        onEnter: revealBatch,
        onEnterBack: revealBatch,
      });
      ScrollTrigger.refresh();
    }, secRef);
    return () => ctx.revert();
  }, [mounted, isMobile, activeWorksReels]);

  return (
    <div
      ref={secRef}
      className="work-section"
      style={{
        minHeight: "100vh",
        backgroundColor: "#3A0B0E",
        backgroundImage: "url(/seamless-texture.webp)",
        backgroundRepeat: "repeat",
        backgroundSize: "600px 600px",
        backgroundPosition: "0 0",
        color: "var(--brand-cream)",
        paddingTop: 1,
        position: "relative",
      }}
    >
      {/* Static lightweight grain texture overlay (zero CPU feTurbulence filter overhead) */}
      <div aria-hidden="true" style={{
        position: "fixed", inset: 0, pointerEvents: "none", zIndex: 1, opacity: 0.035,
        backgroundImage: 'url("/grain.png")',
        backgroundSize: "128px 128px",
        contain: "strict",
      }} />

      <Link href="/#reels" style={{
        position: "absolute", top: "clamp(20px, 4vw, 32px)", left: "clamp(16px, 4vw, 32px)", zIndex: 50,
        display: "inline-flex", alignItems: "center", gap: 8,
        color: "rgba(247,230,204,0.7)", fontFamily: "var(--font-mono)",
        fontSize: 10, letterSpacing: "0.2em", textTransform: "uppercase",
        textDecoration: "none", transition: "color 0.3s ease"
      }}
      onMouseEnter={(e) => e.currentTarget.style.color = "var(--brand-gold)"}
      onMouseLeave={(e) => e.currentTarget.style.color = "rgba(247,230,204,0.7)"}
      >
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M19 12H5M12 19l-7-7 7-7" />
        </svg>
        Back
      </Link>


      {/* Section header */}
      <div
        style={{
          padding: "clamp(48px, 7vw, 80px) clamp(16px, 4vw, 48px)",
          textAlign: "center",
        }}
      >
        <div className="eyebrow-label" style={{ justifyContent: "center" }}>
          Full Showcase
        </div>
        <h1 className="c-heading" style={{ margin: "14px 0 12px" }}>
          Our <i>Works</i>
        </h1>
        <p style={{
          fontFamily: "var(--font-body)",
          fontSize: "clamp(15px, 1.5vw, 17px)",
          color: "rgba(245,230,204,0.45)",
          marginTop: 16,
          maxWidth: 520,
          margin: "16px auto 0",
          lineHeight: 1.7,
        }}>
          Every reel is a love story, a celebration, a memory frozen in motion. Browse by category and click to watch.
        </p>
      </div>

      {/* Work grid */}
      <div style={{ maxWidth: 1200, margin: "0 auto", padding: "clamp(24px, 4vw, 48px) 0" }}>
        {!mounted ? (
          <div style={{ minHeight: "50vh" }} />
        ) : isMobile ? (
          // Mobile Layout: Live Stories First + Category Reel Strips
          <div style={{ display: "flex", flexDirection: "column", gap: 32 }}>
            {/* Top Mobile Live Stories Strip (uniform style with category strips) */}
            <div id="cat-mobile-live-stories" data-cat-id="live-stories" data-cat-label="Live Stories">
              <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 14, padding: "0 16px" }}>
                <h3 style={{ fontFamily: "'Playfair Display', Georgia, serif", fontSize: "clamp(20px, 5vw, 25px)", fontWeight: 400, fontStyle: "italic", margin: 0, color: "rgba(246, 229, 203, 0.88)", letterSpacing: "0.02em" }}>
                  Live Stories
                </h3>
                <div style={{ flex: 1, height: 1, background: "linear-gradient(90deg, rgba(212,184,150,0.22) 0%, transparent 100%)" }} />
              </div>
              <div
                style={{
                  display: "flex", gap: 8, overflowX: "auto", padding: "0 16px",
                  scrollbarWidth: "none", msOverflowStyle: "none", WebkitOverflowScrolling: "touch",
                }}
                className="cat-scroll"
                onTouchStart={(e) => {
                  touchStartPos.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
                  touchMovedRef.current = false;
                }}
                onTouchMove={(e) => {
                  const dist = Math.hypot(
                    e.touches[0].clientX - touchStartPos.current.x,
                    e.touches[0].clientY - touchStartPos.current.y
                  );
                  if (dist > 8) touchMovedRef.current = true;
                }}
              >
                {liveStories.map((item) => (
                  <div
                    key={item.id}
                    className="work-card-mobile"
                    onClick={(e) => {
                      if (touchMovedRef.current) return;
                      expandCardAndOpenModal(e.currentTarget, item, liveStories);
                    }}
                    style={{
                      flexShrink: 0, width: 86, aspectRatio: "9/16", borderRadius: 10,
                      background: "var(--brand-maroon-dark)", position: "relative",
                      overflow: "hidden", cursor: "pointer",
                      border: "1.5px solid rgba(212,184,150,0.45)",
                    }}
                  >
                    <img src={item.poster} alt={`${item.title} — Live wedding story by Shaadi Pitara`} loading="lazy" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                    <span style={{
                      position: "absolute", top: 5, left: 5, zIndex: 5,
                      padding: "2px 5px", borderRadius: 3,
                      background: "rgba(20,4,6,0.78)", border: "1px solid rgba(232,197,142,0.45)",
                      fontFamily: "var(--font-mono)", fontSize: 7.5, letterSpacing: "0.08em",
                      color: "#FFE3B3", textTransform: "uppercase",
                    }}>
                      LIVE
                    </span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        if (touchMovedRef.current) return;
                        const card = e.currentTarget.closest(".work-card-mobile");
                        expandCardAndOpenModal(card, item, liveStories);
                      }}
                      aria-label={`Play story ${item.title}`}
                      style={{
                        position: "absolute", top: "50%", left: "50%",
                        transform: "translate(-50%,-50%)", zIndex: 6,
                        width: 30, height: 30, borderRadius: "50%",
                        background: "rgba(10,2,3,0.72)", backdropFilter: "blur(4px)",
                        border: "1.5px solid rgba(212,184,150,0.7)",
                        display: "flex", alignItems: "center", justifyContent: "center",
                        cursor: "pointer",
                      }}
                    >
                      <svg width="10" height="10" viewBox="0 0 24 24" fill="var(--brand-cream)" style={{ marginLeft: 1 }}>
                        <polygon points="6 3 20 12 6 21 6 3" />
                      </svg>
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {reelCategories.map((cat) => {
              const catReels = orderedReels.filter((r) => r.category === cat.id);
              if (catReels.length === 0) return null;
              return (
                <div key={cat.id} id={`cat-mobile-${cat.id}`} data-cat-id={cat.id} data-cat-label={formatCategoryHeading(cat)}>
                  {/* Header */}
                  <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 14, padding: "0 16px" }}>
                    <h3 style={{ fontFamily: "'Playfair Display', Georgia, serif", fontSize: "clamp(20px, 5vw, 25px)", fontWeight: 400, fontStyle: "italic", margin: 0, color: "rgba(246, 229, 203, 0.88)", letterSpacing: "0.02em" }}>
                      {formatCategoryHeading(cat)}
                    </h3>
                    <div style={{ flex: 1, height: 1, background: "linear-gradient(90deg, rgba(212,184,150,0.22) 0%, transparent 100%)" }} />
                  </div>
                  {/* Strip */}
                  <div
                    style={{
                      display: "flex", gap: 8, overflowX: "auto", padding: "0 16px",
                      scrollbarWidth: "none", msOverflowStyle: "none", WebkitOverflowScrolling: "touch",
                    }}
                    className="cat-scroll"
                    onTouchStart={(e) => {
                      touchStartPos.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
                      touchMovedRef.current = false;
                    }}
                    onTouchMove={(e) => {
                      const dist = Math.hypot(
                        e.touches[0].clientX - touchStartPos.current.x,
                        e.touches[0].clientY - touchStartPos.current.y
                      );
                      if (dist > 8) touchMovedRef.current = true;
                    }}
                  >
                    <style>{`.cat-scroll::-webkit-scrollbar { display: none; }`}</style>
                    {catReels.map((item) => (
                      <div
                        key={item.id}
                        className="work-card-mobile"
                        onClick={(e) => {
                          if (touchMovedRef.current) return;
                          expandCardAndOpenModal(e.currentTarget, item, orderedReels);
                        }}
                        style={{
                          flexShrink: 0, width: 80, aspectRatio: "9/16", borderRadius: 8,
                          background: "var(--brand-maroon-dark)", position: "relative",
                          overflow: "hidden", cursor: "pointer", border: "1px solid rgba(212,184,150,0.15)",
                        }}
                      >
                        <img src={item.poster} alt={`${item.title} — ${item.category} wedding reel for ${item.couple} by Shaadi Pitara`} loading="lazy" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                        {/* Play button */}
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            if (touchMovedRef.current) return;
                            const card = e.currentTarget.closest(".work-card-mobile");
                            expandCardAndOpenModal(card, item, orderedReels);
                          }}
                          aria-label={`Play ${item.title}`}
                          style={{
                            position: "absolute", top: "50%", left: "50%",
                            transform: "translate(-50%,-50%)", zIndex: 6,
                            width: 30, height: 30, borderRadius: "50%",
                            background: "rgba(10,2,3,0.72)", backdropFilter: "blur(4px)",
                            border: "1.5px solid rgba(212,184,150,0.6)",
                            display: "flex", alignItems: "center", justifyContent: "center",
                            cursor: "pointer",
                          }}
                        >
                          <svg width="10" height="10" viewBox="0 0 24 24" fill="var(--brand-cream)" style={{ marginLeft: 1 }}>
                            <polygon points="6 3 20 12 6 21 6 3" />
                          </svg>
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 64 }}>
            {/* Top Desktop Row: Live Stories (uniform category style) */}
            <DesktopDraggableRow
              cat={{
                id: "live-stories",
                label: "Live Stories",
                isStory: true,
              }}
              catReels={liveStories}
              onCardClick={(cardEl, story) => expandCardAndOpenModal(cardEl, story, liveStories)}
              openModal={(story) => openModal(story, liveStories)}
            />

            {/* 9 Curated Category Reel Rows */}
            {reelCategories.map((cat) => {
              const catReels = orderedReels.filter((r) => r.category === cat.id);
              if (catReels.length === 0) return null;
              return (
                <DesktopDraggableRow
                  key={cat.id}
                  cat={cat}
                  catReels={catReels}
                  onCardClick={(cardEl, item) => expandCardAndOpenModal(cardEl, item, orderedReels)}
                  openModal={(item) => openModal(item, orderedReels)}
                />
              );
            })}
          </div>
        )}

        {/* See More on Instagram */}
        <div style={{ textAlign: "center", marginTop: "clamp(48px, 6vw, 64px)", zIndex: 10, position: "relative" }}>
          <a
            href="https://www.instagram.com/shaadi.pitara/"
            target="_blank"
            rel="noopener noreferrer"
            style={{
              display: "inline-flex", alignItems: "center", gap: 10,
              padding: "14px 32px", background: "transparent",
              color: "var(--brand-cream)", fontFamily: "var(--font-body)",
              fontSize: 10, fontWeight: 600, letterSpacing: "0.2em",
              textTransform: "uppercase", border: "1px solid rgba(212,184,150,0.25)",
              textDecoration: "none", cursor: "pointer", borderRadius: 0,
              transition: "all 0.35s ease",
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.borderColor = "rgba(212,184,150,0.55)";
              e.currentTarget.style.background = "rgba(212,184,150,0.06)";
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.borderColor = "rgba(212,184,150,0.25)";
              e.currentTarget.style.background = "transparent";
            }}
          >
            SEE MORE ON INSTAGRAM &rarr;
          </a>
        </div>
      </div>

      <ReelVideoModal
        isOpen={modalOpen}
        reel={activeReel}
        reelsList={activeModalList}
        activeIndex={activeReelIndex}
        categoryLabel={
          activeReel?.isStory
            ? "Live Story"
            : reelCategories.find((c) => c.id === activeReel?.category)?.label || ""
        }
        isMobile={isMobile}
        onClose={closeModal}
        onNavigate={navigateModal}
        onSelectIndex={selectModalIndex}
      />
    </div>
  );
}
