import type { ContentType } from "@types";

/** UPDATED.STAND.pdf §4 — min/max width (mm) checked on final usable sections. */
export const CONTENT_WIDTH_LIMITS_MM: Record<
  ContentType,
  { min: number; max: number }
> = {
  open: { min: 200, max: 600 },
  door: { min: 300, max: 600 },
  drawer: { min: 300, max: 800 },
};

/**
 * §4: "If a final section contains multiple functional requirements, the
 * effective minimum is the highest required minimum and the effective
 * maximum is the lowest required maximum."
 */
export function effectiveWidthLimitMm(contentTypes: ContentType[]): {
  min: number;
  max: number;
} {
  if (contentTypes.length === 0) {
    throw new Error("effectiveWidthLimitMm: at least one content type is required");
  }
  const limits = contentTypes.map((t) => CONTENT_WIDTH_LIMITS_MM[t]);
  return {
    min: Math.max(...limits.map((l) => l.min)),
    max: Math.min(...limits.map((l) => l.max)),
  };
}
