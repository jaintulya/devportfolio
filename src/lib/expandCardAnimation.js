import { gsap } from "gsap";
import { lenisRef } from "@/components/SmoothScroll";
import {
  WORKBG_MOBILE_BACKGROUND,
  WORKBG_DESKTOP_BACKGROUND,
  WORKBG_TOP_ORNAMENT_CSS,
  WORKBG_BOTTOM_ORNAMENT_CSS,
} from "@/components/WorkBgOrnaments";

function setSafeText(el, text) {
  el.textContent = text || "";
}

/**
 * Unified GSAP card-to-modal expand transition for BOTH Mobile & Desktop.
 * Measures the exact target portrait/video slot inside the full /workbg.webp modal shell
 * and animates the card clone smoothly into that exact rect while the shell and text reveal underneath.
 */
export function expandCardToModal({
  cardElement,
  reel,
  index = 0,
  totalCount = 1,
  categoryLabel = "",
  onComplete,
}) {
  if (typeof window !== "undefined") window.__lenis?.stop();
  lenisRef.current?.stop();

  const rect = cardElement.getBoundingClientRect();
  const viewportW = window.innerWidth;
  const viewportH = window.innerHeight;
  const isMobileScreen = viewportW < 768;

  const is16x9 = reel.aspect === "16:9";
  const is4x5 = reel.aspect === "4:5";

  // 1. Root overlay & blur backdrop
  const overlay = document.createElement("div");
  overlay.style.cssText = `
    position: fixed; inset: 0; z-index: 99995;
    pointer-events: none; overflow: hidden;
  `;
  document.body.appendChild(overlay);

  const backdrop = document.createElement("div");
  backdrop.style.cssText = `
    position: fixed; inset: 0;
    background: rgba(15, 3, 5, 0.82);
    backdrop-filter: blur(14px); -webkit-backdrop-filter: blur(14px);
    opacity: 0;
  `;
  overlay.appendChild(backdrop);

  const modalWrapper = document.createElement("div");
  modalWrapper.style.cssText = `
    position: fixed; inset: 0;
    display: flex; align-items: center; justify-content: center;
    padding: ${isMobileScreen ? "6px 8px" : "clamp(16px, 3vw, 40px)"};
  `;
  overlay.appendChild(modalWrapper);

  // Exact matching Modal Shell (/workbg.webp maroon texture + mobile ornate corner layers)
  const modalShell = document.createElement("div");
  modalShell.style.cssText = `
    display: flex; align-items: center;
    gap: ${isMobileScreen ? "8px" : "40px"};
    width: 100%;
    max-width: ${isMobileScreen ? "min(400px, 95vw)" : "920px"};
    max-height: ${isMobileScreen ? "calc(100svh - 12px)" : "90vh"};
    flex-direction: ${isMobileScreen ? "column" : "row"};
    overflow: hidden;
    background: ${isMobileScreen ? WORKBG_MOBILE_BACKGROUND : WORKBG_DESKTOP_BACKGROUND};
    backdrop-filter: blur(15px); -webkit-backdrop-filter: blur(15px);
    border-radius: ${isMobileScreen ? "18px" : "24px"};
    border: 1.5px solid rgba(212,184,150,0.22);
    box-shadow: 0 35px 90px rgba(0,0,0,0.88), 0 0 0 1px rgba(212,184,150,0.1);
    position: relative;
    padding: ${isMobileScreen ? "6px 12px 10px" : "32px 38px"};
    opacity: 0;
    transform: scale(0.97);
  `;
  modalWrapper.appendChild(modalShell);

  if (isMobileScreen) {
    const topOrnaments = document.createElement("div");
    topOrnaments.style.cssText = WORKBG_TOP_ORNAMENT_CSS;
    const bottomOrnaments = document.createElement("div");
    bottomOrnaments.style.cssText = WORKBG_BOTTOM_ORNAMENT_CSS;
    modalShell.append(topOrnaments, bottomOrnaments);
  }

  // Mobile Top Header Bar inside modalShell so layout rect matches real modal pixel-for-pixel
  let mobileHeaderEl = null;
  if (isMobileScreen) {
    mobileHeaderEl = document.createElement("div");
    mobileHeaderEl.style.cssText = `
      position: relative; z-index: 20;
      width: 100%; display: flex; align-items: center; justify-content: space-between;
      padding: 2px 0 6px; border-bottom: 1px solid rgba(212,184,150,0.14);
      opacity: 0; transform: translateY(-6px); flex-shrink: 0;
    `;
    const metaText = document.createElement("span");
    metaText.style.cssText = `font-family: var(--font-mono); font-size: 9px; letter-spacing: 0.18em; color: var(--brand-gold); text-transform: uppercase;`;
    setSafeText(metaText, `${categoryLabel} · ${String(index + 1).padStart(2, "0")}/${String(Math.max(totalCount, 1)).padStart(2, "0")}`);
    const closeCircle = document.createElement("div");
    closeCircle.style.cssText = `width: 28px; height: 28px; border-radius: 50%; background: rgba(212,184,150,0.14); border: 1px solid rgba(212,184,150,0.34);`;
    mobileHeaderEl.append(metaText, closeCircle);
    modalShell.appendChild(mobileHeaderEl);
  }

  // Exact video slot geometry matching ReelVideoModal.jsx pixel-for-pixel
  const shellW = isMobileScreen ? Math.min(400, viewportW * 0.95) - 24 : Math.min(350, viewportW * 0.36);
  let targetVideoW, targetVideoH;
  if (isMobileScreen) {
    if (is16x9) {
      targetVideoW = shellW;
      targetVideoH = Math.min(viewportH * 0.48, shellW * (9 / 16));
    } else if (is4x5) {
      targetVideoH = Math.min(viewportH * 0.54, 440, shellW * (5 / 4));
      targetVideoW = targetVideoH * (4 / 5);
    } else {
      targetVideoH = Math.min(viewportH * 0.59, 500, shellW * (16 / 9));
      targetVideoW = targetVideoH * (9 / 16);
    }
  } else {
    if (is16x9) {
      targetVideoW = Math.min(420, viewportW * 0.4);
      targetVideoH = Math.min(viewportH * 0.72, targetVideoW * (9 / 16));
    } else {
      targetVideoH = Math.min(viewportH * 0.76, 620);
      targetVideoW = targetVideoH * (9 / 16);
    }
  }

  const videoPlaceholder = document.createElement("div");
  videoPlaceholder.style.cssText = `
    position: relative; z-index: 10; flex-shrink: 0;
    width: ${targetVideoW}px;
    height: ${targetVideoH}px;
    border-radius: ${isMobileScreen ? "14px" : "16px"};
    visibility: hidden;
  `;
  modalShell.appendChild(videoPlaceholder);

  // Info Panel matching ReelVideoModal right/bottom pane
  const infoPanel = document.createElement("div");
  infoPanel.style.cssText = `
    position: relative; z-index: 10;
    flex: ${isMobileScreen ? "0 0 auto" : "1"}; min-width: 0;
    display: flex; flex-direction: column; width: 100%;
    padding: ${isMobileScreen ? "2px 0 0" : "4px 6px 4px 0"};
  `;
  modalShell.appendChild(infoPanel);

  if (!isMobileScreen) {
    const indexEl = document.createElement("div");
    indexEl.style.cssText = `
      font-family: var(--font-mono); font-size: 10px; letter-spacing: 0.28em;
      color: rgba(212,184,150,0.48); margin-bottom: 14px; text-transform: uppercase;
      opacity: 0; transform: translateX(26px);
    `;
    setSafeText(indexEl, `${String(index + 1).padStart(2, "0")} / ${String(Math.max(totalCount, 1)).padStart(2, "0")}`);
    infoPanel.appendChild(indexEl);

    const pillEl = document.createElement("div");
    pillEl.style.cssText = `
      display: inline-flex; align-items: center; gap: 8px; margin-bottom: 14px;
      padding: 5px 14px; background: rgba(212,184,150,0.07);
      border: 1px solid rgba(212,184,150,0.18); border-radius: 100px; align-self: flex-start;
      opacity: 0; transform: translateX(26px);
    `;
    const pillText = document.createElement("span");
    pillText.style.cssText = `font-family: var(--font-mono); font-size: 10px; letter-spacing: 0.2em; text-transform: uppercase; color: var(--brand-gold);`;
    setSafeText(pillText, categoryLabel || reel.category);
    pillEl.appendChild(pillText);
    infoPanel.appendChild(pillEl);
  }

  const titleEl = document.createElement("h2");
  titleEl.style.cssText = `
    font-family: 'Playfair Display', Georgia, serif;
    font-size: ${isMobileScreen ? "16.5px" : "clamp(24px, 3vw, 34px)"};
    font-weight: ${isMobileScreen ? "500" : "400"}; font-style: italic;
    color: var(--brand-cream); line-height: 1.18; margin: 0 0 ${isMobileScreen ? "3px" : "12px"} 0;
    opacity: 0; transform: ${isMobileScreen ? "translateY(12px)" : "translateX(30px)"};
  `;
  setSafeText(titleEl, reel.title);
  infoPanel.appendChild(titleEl);

  const descEl = document.createElement("p");
  descEl.style.cssText = `
    font-family: var(--font-body);
    font-size: ${isMobileScreen ? "11.5px" : "13.5px"}; line-height: ${isMobileScreen ? "1.42" : "1.5"};
    color: rgba(246,229,203,0.88); margin: 0 0 ${isMobileScreen ? "8px" : "18px"} 0;
    max-height: ${isMobileScreen ? "52px" : "none"}; overflow: hidden;
    opacity: 0; transform: ${isMobileScreen ? "translateY(14px)" : "translateX(26px)"};
  `;
  setSafeText(descEl, reel.description || "");
  infoPanel.appendChild(descEl);

  // Reserve exact height for the single-line action row on mobile so videoPlaceholder lands at exact final Y
  if (isMobileScreen) {
    const actionsSpacer = document.createElement("div");
    actionsSpacer.style.cssText = `width: 100%; height: 30px; visibility: hidden; flex-shrink: 0;`;
    infoPanel.appendChild(actionsSpacer);
  }

  // Measure target rect where the video will actually play!
  const targetRect = videoPlaceholder.getBoundingClientRect();

  // Moving card clone starting exactly at clicked card's coordinates
  const clone = cardElement.cloneNode(true);
  clone.style.cssText = `
    position: fixed;
    left: ${rect.left}px;
    top: ${rect.top}px;
    width: ${rect.width}px;
    height: ${rect.height}px;
    border-radius: 12px;
    overflow: hidden;
    z-index: 99998;
    pointer-events: none;
    box-shadow: 0 20px 60px rgba(0,0,0,0.65);
    border: 1.5px solid rgba(212,184,150,0.22);
  `;
  overlay.appendChild(clone);
  cardElement.style.opacity = "0";

  // Pop-out lift coordinate before sliding smoothly into targetRect
  const centerRatio = is16x9 ? 16 / 9 : is4x5 ? 4 / 5 : 9 / 16;
  const centerW = isMobileScreen ? Math.min(viewportW * 0.62, targetVideoW * 1.15) : Math.min(viewportW * 0.25, 310);
  const centerH = centerW / centerRatio;
  const centerLeft = (viewportW - centerW) / 2;
  const centerTop = (viewportH - centerH) / 2;

  const cloneOverlays = clone.querySelectorAll("button, div[style*='position: absolute']");

  const masterTl = gsap.timeline({
    onComplete: () => {
      onComplete?.();
      gsap.to(overlay, {
        opacity: 0,
        duration: 0.16,
        ease: "power1.out",
        onComplete: () => {
          overlay.remove();
          cardElement.style.opacity = "";
        },
      });
    },
  });

  // Step 1: Smooth lift towards center while backdrop blurs
  masterTl.to(backdrop, { opacity: 1, duration: 0.34, ease: "power2.out" }, 0);
  masterTl.to(
    clone,
    {
      left: centerLeft,
      top: centerTop,
      width: centerW,
      height: centerH,
      borderRadius: 16,
      boxShadow: "0 35px 95px rgba(0, 0, 0, 0.92), 0 0 40px rgba(212, 184, 150, 0.22)",
      duration: 0.34,
      ease: "power3.out",
    },
    0
  );

  // Step 2: Glide cleanly into the EXACT target slot rect as modalShell & info reveal together!
  const glideStart = 0.36;
  masterTl.to(
    clone,
    {
      left: targetRect.left,
      top: targetRect.top,
      width: targetRect.width,
      height: targetRect.height,
      borderRadius: isMobileScreen ? 14 : 16,
      boxShadow: "0 18px 48px rgba(0, 0, 0, 0.72)",
      duration: 0.42,
      ease: "power3.inOut",
    },
    glideStart
  );

  if (cloneOverlays.length > 0) {
    masterTl.to(cloneOverlays, { opacity: 0, duration: 0.22, ease: "power2.out" }, glideStart);
  }

  masterTl.to(modalShell, { opacity: 1, scale: 1, duration: 0.36, ease: "power2.out" }, glideStart + 0.04);
  if (mobileHeaderEl) {
    masterTl.to(mobileHeaderEl, { opacity: 1, y: 0, duration: 0.28, ease: "power2.out" }, glideStart + 0.08);
  }
  masterTl.to(titleEl, { opacity: 1, x: 0, y: 0, duration: 0.32, ease: "power2.out" }, glideStart + 0.1);
  masterTl.to(descEl, { opacity: 1, x: 0, y: 0, duration: 0.32, ease: "power2.out" }, glideStart + 0.14);
}
