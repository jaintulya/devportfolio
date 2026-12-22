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
  { code: "DgxfKFtCNnY", title: "Eshika & Mudit Wedding", tone1: "#9e4a52", tone2: "#36181c" },
];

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
  const columns = new Array(columnCount);

  // Desktop/tablet: fill the bright RIGHT half first so all 24 unique reels are guaranteed visible there;
  // the LEFT half (behind text) only reuses reels from that same right-side deck.
  const rightCount = isMobile ? columnCount : Math.ceil(columnCount / 2);
  const rightStart = columnCount - rightCount;
  const buildOrder = [];
  for (let c = rightStart; c < columnCount; c++) buildOrder.push(c);
  for (let c = rightStart - 1; c >= 0; c--) buildOrder.push(c);

  const rightUsage = new Map(pool.map((r) => [r.code, 0]));
  const totalUsage = new Map(pool.map((r) => [r.code, 0]));
  let cursor = seed ? Math.floor(mulberry32(seed + 17)() * pool.length) : 0;

  for (const cIdx of buildOrder) {
    const isRightHalf = cIdx >= rightStart;
    const neighborCodes = new Set();
    for (const delta of [-1, 1]) {
      const nb = columns[cIdx + delta];
      if (nb) nb.cards.forEach((c) => neighborCodes.add(c.reel.code));
    }
    const farNeighborCodes = new Set();
    for (const delta of [-2, 2]) {
      const nb = columns[cIdx + delta];
      if (nb) nb.cards.forEach((c) => farNeighborCodes.add(c.reel.code));
    }

    const thisColCodes = new Set();
    const chosen = [];

    for (let cardIdx = 0; cardIdx < cardsPerSet; cardIdx++) {
      let best = null;
      let bestScore = Infinity;

      for (let k = 0; k < pool.length; k++) {
        const candidate = pool[(cursor + k) % pool.length];
        if (thisColCodes.has(candidate.code) || neighborCodes.has(candidate.code)) {
          continue;
        }
        const usageScore = isRightHalf
          ? (rightUsage.get(candidate.code) || 0) * 100
          : (totalUsage.get(candidate.code) || 0) * 10;
        const penalty = usageScore + (farNeighborCodes.has(candidate.code) ? 20 : 0);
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
      totalUsage.set(best.code, (totalUsage.get(best.code) || 0) + 1);
      if (isRightHalf) {
        rightUsage.set(best.code, (rightUsage.get(best.code) || 0) + 1);
      }

      chosen.push({ reel: best, cardIdx });
    }

    const speedSec = isMobile ? 36 + (cIdx % 4) * 6 : 52 + (cIdx % 4) * 10;
    columns[cIdx] = {
      cIdx,
      duration: `${speedSec}s`,
      direction: cIdx % 2 ? "reverse" : "normal",
      cards: chosen,
    };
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

export function getInitialVisibleHeroMedia(viewportMode, wallSeed) {
  const columnCount = viewportMode === "mobile" ? 6 : viewportMode === "tablet" ? 7 : 8;
  const isMobile = viewportMode === "mobile";
  const cols = buildDisjointColumns(columnCount, isMobile, wallSeed);
  const visibleRows = isMobile ? 5 : 4;

  const thumbSet = new Set();

  cols.forEach((col) => {
    for (let r = 0; r < visibleRows; r++) {
      const card = col.cards[r];
      if (!card) continue;
      thumbSet.add(card.reel.code);
    }
  });

  return {
    thumbCodes: Array.from(thumbSet),
  };
}
