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

function createSvg(size, viewBox, strokeWidth, children) {
  const ns = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(ns, "svg");
  svg.setAttribute("width", String(size));
  svg.setAttribute("height", String(size));
  svg.setAttribute("viewBox", viewBox);
  svg.setAttribute("fill", strokeWidth === "fill" ? "currentColor" : "none");
  if (strokeWidth !== "fill") {
    svg.setAttribute("stroke", "currentColor");
    svg.setAttribute("stroke-width", String(strokeWidth));
  }
  svg.style.flexShrink = "0";
  for (const [tag, attrs] of children) {
    const node = document.createElementNS(ns, tag);
    for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v));
    svg.appendChild(node);
  }
  return svg;
}

function createIgButtonIcons(igSize, arrowSize, strokeWidth) {
  return {
    ig: createSvg(igSize, "0 0 24 24", strokeWidth, [
      ["rect", { x: 2, y: 2, width: 20, height: 20, rx: 5, ry: 5 }],
      ["path", { d: "M16 11.37A4 4 0 1112.63 8 4 4 0 0116 11.37z" }],
      ["line", { x1: 17.5, y1: 6.5, x2: 17.51, y2: 6.5 }],
    ]),
    ext: createSvg(arrowSize, "0 0 24 24", strokeWidth, [
      ["path", { d: "M18 13v6a2 2 0 01-2 2H5a2 2 0 01-2-2V8a2 2 0 012-2h6M15 3h6v6M10 14L21 3" }],
    ]),
  };
}

/**
 * Unified GSAP card-to-modal expand transition for BOTH Mobile & Desktop.
 * Measures the exact target portrait/video slot inside the full /workbg.webp modal shell
 * and animates the card clone smoothly into that exact rect while the shell and text reveal underneath.
 */
export function expandCardToModal({
  cardElement,
  reel,
  reels = [],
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
    --sp-shell-w: calc(min(400px, 95vw) - 28px);
    display: flex; align-items: center;
    gap: ${isMobileScreen ? "12px" : "44px"};
    width: 100%;
    max-width: ${isMobileScreen ? "min(400px, 95vw)" : "980px"};
    max-height: ${isMobileScreen ? "calc(100svh - 14px)" : "90vh"};
    flex-direction: ${isMobileScreen ? "column" : "row"};
    overflow: hidden;
    background: ${isMobileScreen ? WORKBG_MOBILE_BACKGROUND : WORKBG_DESKTOP_BACKGROUND};
    backdrop-filter: blur(15px); -webkit-backdrop-filter: blur(15px);
    border-radius: ${isMobileScreen ? "18px" : "24px"};
    border: 1.5px solid rgba(212,184,150,0.22);
    box-shadow: 0 35px 90px rgba(0,0,0,0.88), 0 0 0 1px rgba(212,184,150,0.1);
    position: relative;
    padding: ${isMobileScreen ? "10px 14px 16px" : "36px 42px"};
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
  const svh = Math.min(viewportH, document.documentElement?.clientHeight || viewportH);
  const shellW = isMobileScreen ? Math.min(400, viewportW * 0.95) - 28 : Math.min(350, viewportW * 0.36);
  let targetVideoW, targetVideoH;
  if (isMobileScreen) {
    if (is16x9) {
      targetVideoW = shellW;
      targetVideoH = Math.min(svh * 0.48, shellW * (9 / 16));
    } else if (is4x5) {
      targetVideoH = Math.min(svh * 0.54, 455, shellW * (5 / 4));
      targetVideoW = targetVideoH * (4 / 5);
    } else {
      targetVideoH = Math.min(svh * 0.59, 505, shellW * (16 / 9));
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
    flex: ${isMobileScreen ? "0 1 auto" : "1"}; min-width: 0;
    display: flex; flex-direction: column; width: 100%;
    padding: ${isMobileScreen ? "4px 2px 0" : "4px 6px 4px 0"};
  `;
  modalShell.appendChild(infoPanel);

  const revealedInfoEls = [];

  if (!isMobileScreen) {
    const indexEl = document.createElement("div");
    indexEl.style.cssText = `
      font-family: var(--font-mono); font-size: 10px; letter-spacing: 0.28em;
      color: rgba(212,184,150,0.48); margin-bottom: 14px; text-transform: uppercase;
      opacity: 0; transform: translateX(26px);
    `;
    setSafeText(indexEl, `${String(index + 1).padStart(2, "0")} / ${String(Math.max(totalCount, 1)).padStart(2, "0")}`);
    infoPanel.appendChild(indexEl);
    revealedInfoEls.push(indexEl);

    const pillEl = document.createElement("div");
    pillEl.style.cssText = `
      display: inline-flex; align-items: center; gap: 8px; margin-bottom: 14px;
      padding: 5px 14px; background: rgba(212,184,150,0.07);
      border: 1px solid rgba(212,184,150,0.18); border-radius: 100px; align-self: flex-start;
      opacity: 0; transform: translateX(26px);
    `;
    const pillDot = document.createElement("div");
    pillDot.style.cssText = `width: 5px; height: 5px; border-radius: 50%; background: var(--brand-gold);`;
    const pillText = document.createElement("span");
    pillText.style.cssText = `font-family: var(--font-mono); font-size: 10px; letter-spacing: 0.2em; text-transform: uppercase; color: var(--brand-gold);`;
    setSafeText(pillText, categoryLabel || reel.category);
    pillEl.append(pillDot, pillText);
    infoPanel.appendChild(pillEl);
    revealedInfoEls.push(pillEl);
  }

  const titleWords = String(reel.title || "").trim().split(/\s+/).filter(Boolean);
  const prevTitleWord = titleWords.length >= 2 ? titleWords[titleWords.length - 2] : "";
  const isPairedSymbol = prevTitleWord === "&" || prevTitleWord === "|" || prevTitleWord.toLowerCase() === "and";
  const accentCount = isPairedSymbol && titleWords.length >= 3 ? 3 : 1;
  const titleLead = titleWords.length > accentCount ? titleWords.slice(0, -accentCount).join(" ") : "";
  const titleAccent = titleWords.length > 0 ? titleWords.slice(-accentCount).join(" ") : (reel.title || "");
  const accentMatch = String(titleAccent || "").match(/^([A-Za-z])(.*)$/);
  const accentSwashCap = accentMatch ? accentMatch[1] : "";
  const accentRest = accentMatch ? accentMatch[2] : titleAccent;

  const titleEl = document.createElement("h2");
  titleEl.className = "sp-reel-title";
  titleEl.style.cssText = `
    font-family: 'Bodoni Moda', 'SP Display Swash', Georgia, serif;
    font-optical-sizing: auto;
    font-style: italic;
    color: var(--brand-cream);
    text-shadow: 0 2px 10px rgba(0,0,0,0.45);
    letter-spacing: -0.02em;
    max-width: 100%;
    margin: ${isMobileScreen ? "4px 0 10px" : "0 0 14px"};
    ${isMobileScreen
      ? `font-size: ${String(reel.title || "").length > 24 ? "clamp(21px, 5.5vw, 25px)" : "clamp(23px, 6.2vw, 28px)"}; font-weight: 500; line-height: 1.1; white-space: normal;`
      : `font-weight: 400; line-height: 1.0;`
    }
    opacity: 0; transform: ${isMobileScreen ? "translateY(12px)" : "translateX(30px)"};
  `;

  if (isMobileScreen) {
    if (titleLead) {
      const leadSpan = document.createElement("span");
      leadSpan.style.fontWeight = "400";
      setSafeText(leadSpan, `${titleLead} `);
      titleEl.appendChild(leadSpan);
    }
    const accentWrap = document.createElement("span");
    accentWrap.style.fontWeight = "500";
    if (accentSwashCap) {
      const cap = document.createElement("span");
      cap.className = "sp-swash-cap";
      cap.style.cssText = `font-family: 'SP Display Swash', 'Bodoni Moda', Georgia, serif; font-style: italic; font-weight: 500; font-feature-settings: "swsh" 1, "liga" 1, "kern" 1; font-variant-alternates: swash(1); font-size: 1.13em; padding-right: 0.04em; display: inline-block; line-height: 0.9;`;
      setSafeText(cap, accentSwashCap);
      accentWrap.appendChild(cap);
    }
    accentWrap.appendChild(document.createTextNode(accentRest));
    titleEl.appendChild(accentWrap);
  } else {
    if (titleLead) {
      const leadBlock = document.createElement("span");
      leadBlock.style.cssText = `display: block; font-size: clamp(30px, 3vw, 38px); font-weight: 400; line-height: 1.06;`;
      setSafeText(leadBlock, titleLead);
      titleEl.appendChild(leadBlock);
    }
    const accentBlock = document.createElement("span");
    accentBlock.style.cssText = `display: inline-block; font-size: clamp(42px, 4.3vw, 56px); font-weight: 500; line-height: 1.02;`;
    if (accentSwashCap) {
      const cap = document.createElement("span");
      cap.className = "sp-swash-cap";
      cap.style.cssText = `font-family: 'SP Display Swash', 'Bodoni Moda', Georgia, serif; font-style: italic; font-weight: 500; font-feature-settings: "swsh" 1, "liga" 1, "kern" 1; font-variant-alternates: swash(1); font-size: 1.13em; padding-right: 0.04em; display: inline-block; line-height: 0.9;`;
      setSafeText(cap, accentSwashCap);
      accentBlock.appendChild(cap);
    }
    accentBlock.appendChild(document.createTextNode(accentRest));
    titleEl.appendChild(accentBlock);
  }
  infoPanel.appendChild(titleEl);

  const dividerEl = document.createElement("div");
  dividerEl.style.cssText = isMobileScreen
    ? `width: 30px; height: 1.5px; background: rgba(246,229,203,0.72); margin-bottom: 10px; border-radius: 2px; opacity: 0; transform: translateY(10px);`
    : `width: 100%; height: 1px; background: rgba(212,184,150,0.12); margin-bottom: 14px; opacity: 0; transform: translateX(24px);`;
  infoPanel.appendChild(dividerEl);
  revealedInfoEls.push(dividerEl);

  const descEl = document.createElement("p");
  descEl.style.cssText = `
    font-family: var(--font-body);
    font-size: ${isMobileScreen ? "13px" : "16px"}; line-height: ${isMobileScreen ? "1.54" : "1.58"};
    color: rgba(246,229,203,0.92); padding-right: 4px; margin: 0 0 ${isMobileScreen ? "2px" : "18px"} 0;
    max-height: ${isMobileScreen ? "104px" : "144px"}; overflow: hidden;
    opacity: 0; transform: ${isMobileScreen ? "translateY(14px)" : "translateX(26px)"};
  `;
  const descText = (reel.description || "").trim();
  const labelText = reel.isStory ? "Follow @shaadi.pitara" : "Watch on Instagram";
  if (isMobileScreen) {
    if (descText) descEl.appendChild(document.createTextNode(descText));
    const inlineCta = document.createElement("span");
    inlineCta.style.cssText = `
      display: inline-flex; align-items: center; justify-content: center; gap: 5px;
      vertical-align: middle; margin-left: ${descText ? "8px" : "0"}; margin-top: 1px;
      padding: 3.5px 10px; border-radius: 9999px;
      background: linear-gradient(135deg, #F6E5CB 0%, #EAD3B0 100%);
      border: 1px solid rgba(246,229,203,0.92); color: #3A0B0E;
      font-size: 8.5px; font-weight: 600; font-family: var(--font-mono);
      letter-spacing: 0.09em; text-transform: uppercase; white-space: nowrap; line-height: 1.2;
      box-shadow: 0 4px 12px rgba(0,0,0,0.32);
    `;
    const icons = createIgButtonIcons(10, 8, "2.1");
    inlineCta.append(icons.ig, document.createTextNode(labelText), icons.ext);
    descEl.appendChild(inlineCta);
    infoPanel.appendChild(descEl);
  } else {
    setSafeText(descEl, descText);
    infoPanel.appendChild(descEl);
  }

  // Match bottom controls on Desktop (mobile CTA sits cleanly inline at end of description)
  if (!isMobileScreen) {
    if (totalCount > 1) {
      const carouselRow = document.createElement("div");
      carouselRow.style.cssText = `
        display: flex; align-items: center; gap: 12px; width: 100%; margin-bottom: 16px;
        opacity: 0; transform: translateX(22px);
      `;
      const prevCircle = document.createElement("div");
      prevCircle.style.cssText = `
        width: 38px; height: 38px; border-radius: 50%;
        background: rgba(212,184,150,0.08); border: 1px solid rgba(212,184,150,0.26);
        color: var(--brand-cream); display: flex; align-items: center; justify-content: center; flex-shrink: 0;
      `;
      prevCircle.appendChild(createSvg(15, "0 0 24 24", "2", [["path", { d: "M19 12H5M12 19l-7-7 7-7" }]]));

      const thumbTrack = document.createElement("div");
      thumbTrack.style.cssText = `flex: 1; min-width: 0; display: flex; align-items: center; gap: 10px; overflow: hidden; padding: 4px 2px;`;

      const listLen = reels.length || totalCount;
      const previewCount = Math.min(listLen, 7);
      const startOffset = reels.length > 7
        ? Math.max(0, Math.min(reels.length - previewCount, index - Math.floor(previewCount / 2)))
        : 0;

      for (let i = 0; i < previewCount; i++) {
        const realIdx = startOffset + i;
        const thumbItem = reels[realIdx];
        const isCurrentThumb = realIdx === index;
        const thumbBox = document.createElement("div");
        thumbBox.style.cssText = `
          position: relative; width: 60px; height: 76px; border-radius: 10px; overflow: hidden; flex-shrink: 0;
          background: #160406;
          border: ${isCurrentThumb ? "1.5px solid #F6E5CB" : "1px solid rgba(212,184,150,0.22)"};
          box-shadow: ${isCurrentThumb ? "0 0 0 1px rgba(246,229,203,0.45), 0 8px 18px rgba(0,0,0,0.55)" : "none"};
          opacity: ${isCurrentThumb ? "1" : "0.72"};
          transform: ${isCurrentThumb ? "translateY(-1px)" : "none"};
        `;
        if (thumbItem?.poster) {
          const thumbImg = document.createElement("img");
          thumbImg.src = thumbItem.poster;
          thumbImg.alt = "";
          thumbImg.style.cssText = "width: 100%; height: 100%; object-fit: cover; display: block; pointer-events: none;";
          thumbBox.appendChild(thumbImg);
        }
        if (isCurrentThumb) {
          const badgeOverlay = document.createElement("span");
          badgeOverlay.style.cssText = "position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; background: rgba(26,5,7,0.28);";
          const playDot = document.createElement("span");
          playDot.style.cssText = "width: 24px; height: 24px; border-radius: 50%; background: rgba(246,229,203,0.92); color: #3A0B0E; display: flex; align-items: center; justify-content: center; box-shadow: 0 2px 8px rgba(0,0,0,0.45);";
          const playSvg = createSvg(9, "0 0 24 24", "fill", [["polygon", { points: "6 4 20 12 6 20 6 4" }]]);
          playSvg.style.marginLeft = "1px";
          playDot.appendChild(playSvg);
          badgeOverlay.appendChild(playDot);
          thumbBox.appendChild(badgeOverlay);
        }
        thumbTrack.appendChild(thumbBox);
      }

      const nextCircle = document.createElement("div");
      nextCircle.style.cssText = `
        width: 38px; height: 38px; border-radius: 50%;
        background: rgba(212,184,150,0.08); border: 1px solid rgba(212,184,150,0.26);
        color: var(--brand-cream); display: flex; align-items: center; justify-content: center; flex-shrink: 0;
      `;
      nextCircle.appendChild(createSvg(15, "0 0 24 24", "2", [["path", { d: "M5 12h14M12 5l7 7-7 7" }]]));

      carouselRow.append(prevCircle, thumbTrack, nextCircle);
      infoPanel.appendChild(carouselRow);
      revealedInfoEls.push(carouselRow);
    }

    const desktopCta = document.createElement("div");
    desktopCta.style.cssText = `
      margin-top: 4px; width: 100%; padding: 11px 18px; border-radius: 4px;
      background: rgba(212,184,150,0.1); border: 1px solid rgba(212,184,150,0.28);
      color: var(--brand-gold); font-size: 11.5px; font-family: var(--font-mono);
      letter-spacing: 0.14em; text-transform: uppercase;
      display: inline-flex; align-items: center; justify-content: center; gap: 8px;
      opacity: 0; transform: translateX(20px);
    `;
    const icons = createIgButtonIcons(13, 10, "1.95");
    desktopCta.append(icons.ig, document.createTextNode(labelText), icons.ext);
    infoPanel.appendChild(desktopCta);
    revealedInfoEls.push(desktopCta);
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
  if (revealedInfoEls.length > 0) {
    masterTl.to(revealedInfoEls, { opacity: 1, x: 0, y: 0, duration: 0.3, stagger: 0.025, ease: "power2.out" }, glideStart + 0.08);
  }
}
