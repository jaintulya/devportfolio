import fs from "node:fs";
import path from "node:path";
import {
  getActiveWorksReels,
  getHomepageFeaturedReels,
  getPackagePreviewReel,
  liveStories,
} from "../src/lib/reelData.js";

const issues = [];

// 1. Layer A: 15-day /works rotation (26 epochs = >1 year)
for (let we = 0; we <= 25; we++) {
  const list = getActiveWorksReels(we);
  const seen = new Set();
  if (list.length !== 60) issues.push(`worksEpoch=${we}: expected 60 reels, got ${list.length}`);
  for (const r of list) {
    if (seen.has(r.id)) issues.push(`worksEpoch=${we}: duplicate reel id ${r.id}`);
    seen.add(r.id);
    if (r.poster?.startsWith("/") && !fs.existsSync(path.join("public", r.poster))) {
      issues.push(`worksEpoch=${we}: missing poster ${r.poster}`);
    }
    if (r.videoUrl?.startsWith("/") && !fs.existsSync(path.join("public", r.videoUrl))) {
      issues.push(`worksEpoch=${we}: missing video ${r.videoUrl}`);
    }
  }
}

// 2. Layer B: 7-day x 15-day homepage featured rotation
for (let we = 0; we <= 10; we++) {
  for (let he = 0; he <= 25; he++) {
    const list = getHomepageFeaturedReels(0, we, he);
    const seen = new Set();
    if (list.length !== 9) issues.push(`we=${we},he=${he}: expected 9 featured reels, got ${list.length}`);
    for (const r of list) {
      if (seen.has(r.id)) issues.push(`we=${we},he=${he}: duplicate featured id ${r.id}`);
      seen.add(r.id);
    }
  }
}

// 3. Layer C: 1-day /packages showcase rotation (40 days)
for (let pe = 0; pe <= 40; pe++) {
  const r = getPackagePreviewReel(0, pe);
  if (!r?.id || !r?.poster || !r?.videoUrl) {
    issues.push(`pkgEpoch=${pe}: invalid package preview reel`);
    continue;
  }
  if (r.poster.startsWith("/") && !fs.existsSync(path.join("public", r.poster))) {
    issues.push(`pkgEpoch=${pe}: missing poster ${r.poster}`);
  }
  if (r.videoUrl.startsWith("/") && !fs.existsSync(path.join("public", r.videoUrl))) {
    issues.push(`pkgEpoch=${pe}: missing video ${r.videoUrl}`);
  }
}

// 4. Live stories posters
for (const s of liveStories) {
  if (s.poster?.startsWith("/") && !fs.existsSync(path.join("public", s.poster))) {
    issues.push(`liveStories: missing poster ${s.poster}`);
  }
}

if (issues.length > 0) {
  console.error("Rotation integrity check FAILED:\n" + issues.join("\n"));
  process.exit(1);
}

console.log("Rotation integrity check PASSED (26x 15-day, 286x 7-day/15-day, 41x 1-day epochs, all local assets verified).");
