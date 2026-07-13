import type { ContentType } from "@types";

/** Named width pattern from UPDATED.STAND.pdf §5 — approved shapes for a parent group. */
export type WidthPatternName =
  | "equal-split"
  | "half-split"
  | "equal-thirds"
  | "equal-quarters"
  | "equal-outer-free-middle"
  | "half-plus-two-quarters"
  | "two-quarters-plus-half"
  | "half-locked-nested";

/** Final usable opening — the only node type width/height limits apply to. */
export type WidthLeaf = {
  kind: "leaf";
  id: string;
  contentType: ContentType;
  /** Fraction of the parent group's width, 0–1. */
  ratio: number;
};

/** Container node — never gets content limits unless it also has its own leaf. */
export type WidthGroup = {
  kind: "group";
  id: string;
  pattern: WidthPatternName;
  ratio: number;
  children: WidthNode[];
};

export type WidthNode = WidthLeaf | WidthGroup;
