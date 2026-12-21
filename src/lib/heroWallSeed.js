// Shared Hero Wall reel deck & deterministic per-visit seed coordination
// Keeps Preloader initial warmup 100% aligned with Screen-1 visible Hero cards
// so zero unshown Hero clips download until marquee motion brings them on-screen.

export const HERO_WALL_REELS = [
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

// Anti-clump 80% schedule (8 playing, 2 paused at indices 4 & 9): max separation vertically & horizontally
export const HERO_80_SLOTS = new Set([0, 1, 2, 3, 5, 6, 7, 8]);

// Hardware-safe decoder budgets by quality tier & viewport (prevents software H.264 fallback on phones/laptops)
export const HERO_COL_CAPS = {
  desktop: [2, 2, 3, 2, 2, 2, 1], // sum = 14 on high-tier desktop
  tablet: [2, 2, 2, 2, 1, 1],     // sum = 10 on high-tier tablet
  mobile: [1, 1, 1, 1, 1, 1],     // sum = 6 on high-tier mobile (strictly hardware-accelerated)
};

// Medium-tier device caps (<=4 cores or <=4GB RAM)
export const HERO_MED_CAPS = {
  desktop: [1, 2, 2, 1, 1, 1, 1], // sum = 9
  tablet: [1, 1, 2, 1, 1, 1],     // sum = 7
  mobile: [1, 1, 1, 1, 1, 0],     // sum = 5
};

// Lightweight fallback quotas on low-end devices (<=2 cores/<=2GB) or slow 2G/3G / Save-Data mode
export const HERO_SLOW_CAPS = {
  desktop: [1, 0, 1, 1, 1, 0, 1], // sum = 5
  tablet: [1, 0, 1, 1, 0, 1],     // sum = 4
  mobile: [1, 0, 1, 0, 1, 0],     // sum = 3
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

export function buildDisjointColumns(columnCount, isMobile, seed = 0) {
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

export function getVisitHeroConfig() {
  if (typeof window === "undefined") {
    return { wallSeed: 0, maskStep: 0 };
  }
  if (window.__spHeroVisit) {
    return window.__spHeroVisit;
  }
  const rand = window.crypto?.getRandomValues
    ? window.crypto.getRandomValues(new Uint32Array(2))
    : [Math.floor(Math.random() * 0x7fffffff), Math.floor(Math.random() * 5)];
  const cfg = {
    wallSeed: (rand[0] % 0x7ffffffe) + 1,
    maskStep: (rand[1] % 5) * 2,
  };
  window.__spHeroVisit = cfg;
  return cfg;
}

export function getInitialVisibleHeroMedia(viewportMode, wallSeed, maskStep) {
  const columnCount = viewportMode === "mobile" ? 6 : viewportMode === "tablet" ? 6 : 7;
  const isMobile = viewportMode === "mobile";
  const caps = HERO_COL_CAPS[viewportMode] || HERO_COL_CAPS.desktop;
  const cols = buildDisjointColumns(columnCount, isMobile, wallSeed);
  const visibleRows = isMobile ? 5 : 4;

  const thumbSet = new Set();
  const videoSet = new Set();

  cols.forEach((col, cIdx) => {
    let colVideos = 0;
    const colCap = caps[cIdx] ?? 1;
    for (let r = 0; r < visibleRows; r++) {
      const card = col.cards[r];
      if (!card) continue;
      thumbSet.add(card.reel.code);
      if (colVideos < colCap && HERO_80_SLOTS.has((card.cardIdx + cIdx * 2 + maskStep) % 10)) {
        videoSet.add(card.reel.code);
        colVideos++;
      }
    }
  });

  return {
    thumbCodes: Array.from(thumbSet),
    videoCodes: Array.from(videoSet),
  };
}
