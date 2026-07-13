export type { WidthGroup, WidthLeaf, WidthNode, WidthPatternName } from "./types.ts";
export { CONTENT_WIDTH_LIMITS_MM, effectiveWidthLimitMm } from "./widthLimits.ts";
export { initEqualSplit, matchWidthPattern, WIDTH_PATTERNS } from "./patterns.ts";
export {
  isValidWidthLayout,
  validateWidthNode,
  type LayoutViolation,
} from "./validateLayout.ts";
