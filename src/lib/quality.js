"use client";

export function getQualityTier() {
  if (typeof window === "undefined") return "high";
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return "off";
  const cores = typeof navigator.hardwareConcurrency === "number" ? navigator.hardwareConcurrency : null;
  const mem = typeof navigator.deviceMemory === "number" ? navigator.deviceMemory : null;
  // Only downgrade on deviceMemory when the browser actually reports it (Safari/iOS omit it)
  if ((cores !== null && cores <= 2) || (mem !== null && mem <= 2)) return "low";
  if ((cores !== null && cores <= 4) || (mem !== null && mem <= 4)) return "medium";
  return "high";
}