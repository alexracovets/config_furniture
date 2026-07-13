import { effectiveWidthLimitMm } from "./widthLimits.ts";
import { matchWidthPattern } from "./patterns.ts";
import type { WidthNode } from "./types.ts";

export type LayoutViolation = {
  nodeId: string;
  reason: "min-width" | "max-width" | "unmatched-pattern";
  widthMm?: number;
  limitMm?: number;
};

/**
 * UPDATED.STAND.pdf §8 — validate a width tree against both the snap-pattern
 * rule (children ratios must match an approved shape) and the leaf min/max
 * content limits. Groups themselves never carry width limits (§10).
 */
export function validateWidthNode(
  node: WidthNode,
  parentWidthMm: number,
): LayoutViolation[] {
  const widthMm = node.ratio * parentWidthMm;

  if (node.kind === "leaf") {
    const { min, max } = effectiveWidthLimitMm([node.contentType]);
    const violations: LayoutViolation[] = [];
    if (widthMm < min - 1e-6) {
      violations.push({
        nodeId: node.id,
        reason: "min-width",
        widthMm,
        limitMm: min,
      });
    }
    if (widthMm > max + 1e-6) {
      violations.push({
        nodeId: node.id,
        reason: "max-width",
        widthMm,
        limitMm: max,
      });
    }
    return violations;
  }

  const childRatios = node.children.map((c) => c.ratio);
  const violations: LayoutViolation[] = [];

  if (matchWidthPattern(childRatios) === null) {
    violations.push({ nodeId: node.id, reason: "unmatched-pattern" });
  }

  for (const child of node.children) {
    violations.push(...validateWidthNode(child, widthMm));
  }

  return violations;
}

export function isValidWidthLayout(
  node: WidthNode,
  totalWidthMm: number,
): boolean {
  return validateWidthNode(node, totalWidthMm).length === 0;
}
