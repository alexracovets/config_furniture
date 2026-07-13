import type { WidthPatternName } from "./types.ts";

const EPS = 1e-6;

/** UPDATED.STAND.pdf §3 — starting state: N equal parts of the parent group. */
export function initEqualSplit(count: number): number[] {
  if (count < 1) {
    throw new Error("initEqualSplit: count must be >= 1");
  }
  return Array.from({ length: count }, () => 1 / count);
}

/**
 * UPDATED.STAND.pdf §5 — approved flat (non-nested) width patterns, keyed by
 * name, each valid only for its listed child count. `equal-outer-free-middle`
 * takes the free middle ratio as a parameter; every other pattern is fixed.
 */
export const WIDTH_PATTERNS: Record<
  WidthPatternName,
  { childCount: number | number[]; ratios: (middleRatio?: number) => number[] }
> = {
  "equal-split": {
    childCount: [1, 2, 3, 4, 5],
    ratios: () => {
      throw new Error("equal-split ratios depend on count — use initEqualSplit");
    },
  },
  "half-split": {
    childCount: 2,
    ratios: () => [0.5, 0.5],
  },
  "equal-thirds": {
    childCount: 3,
    ratios: () => [1 / 3, 1 / 3, 1 / 3],
  },
  "equal-quarters": {
    childCount: 4,
    ratios: () => [0.25, 0.25, 0.25, 0.25],
  },
  "equal-outer-free-middle": {
    childCount: 3,
    ratios: (middleRatio = 1 / 3) => [
      (1 - middleRatio) / 2,
      middleRatio,
      (1 - middleRatio) / 2,
    ],
  },
  "half-plus-two-quarters": {
    childCount: 3,
    ratios: () => [0.5, 0.25, 0.25],
  },
  "two-quarters-plus-half": {
    childCount: 3,
    ratios: () => [0.25, 0.25, 0.5],
  },
  "half-locked-nested": {
    // Structural: one side is exactly 1/2, the other is a nested group that
    // internally resizes. Only the top-level 1/2 + 1/2 split is validated here.
    childCount: 2,
    ratios: () => [0.5, 0.5],
  },
};

function ratiosMatch(a: number[], b: number[], tolerance: number): boolean {
  if (a.length !== b.length) return false;
  return a.every((r, i) => Math.abs(r - b[i]!) <= tolerance);
}

/**
 * UPDATED.STAND.pdf §8 step 3 — does this ratio array (already normalized to
 * sum to 1) match one of the approved snap patterns for its child count?
 * Returns the first matching pattern name, or null if none match.
 */
export function matchWidthPattern(
  ratios: number[],
  tolerance = 1e-3,
): WidthPatternName | null {
  const sum = ratios.reduce((a, b) => a + b, 0);
  if (Math.abs(sum - 1) > EPS + tolerance) return null;

  if (ratiosMatch(ratios, initEqualSplit(ratios.length), tolerance)) {
    return "equal-split";
  }

  for (const [name, def] of Object.entries(WIDTH_PATTERNS) as [
    WidthPatternName,
    (typeof WIDTH_PATTERNS)[WidthPatternName],
  ][]) {
    if (name === "equal-split") continue;
    const counts = Array.isArray(def.childCount)
      ? def.childCount
      : [def.childCount];
    if (!counts.includes(ratios.length)) continue;

    if (name === "equal-outer-free-middle") {
      // Free middle: only the outer-equality constraint is fixed.
      if (
        ratios.length === 3 &&
        Math.abs(ratios[0]! - ratios[2]!) <= tolerance
      ) {
        return name;
      }
      continue;
    }

    if (ratiosMatch(ratios, def.ratios(), tolerance)) {
      return name;
    }
  }

  return null;
}
