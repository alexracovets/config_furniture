import { test } from "node:test";
import assert from "node:assert/strict";
import { validateWidthNode, isValidWidthLayout } from "./validateLayout.ts";
import type { WidthNode } from "./types.ts";

// STAND.pdf §6 — "1 section": no divider resize, only content-limit check.
test("§6 1 section: single leaf validated against its own content limits only", () => {
  const tree: WidthNode = {
    kind: "group",
    id: "cabinet",
    pattern: "equal-split",
    ratio: 1,
    children: [{ kind: "leaf", id: "only", contentType: "open", ratio: 1 }],
  };
  assert.equal(isValidWidthLayout(tree, 400), true); // 400mm open, within 200-600
  assert.equal(isValidWidthLayout(tree, 100), false); // below 200mm min
});

// §6 "5 sections": left half contains 2 sections, right half contains 3 sections — depth-2 nesting on BOTH sides.
test("§6 5 sections: left half nested into 2, right half nested into 3", () => {
  const tree: WidthNode = {
    kind: "group",
    id: "cabinet",
    pattern: "half-split",
    ratio: 1,
    children: [
      {
        kind: "group",
        id: "left-half",
        pattern: "half-split",
        ratio: 0.5,
        children: [
          { kind: "leaf", id: "left-a", contentType: "door", ratio: 0.5 },
          { kind: "leaf", id: "left-b", contentType: "door", ratio: 0.5 },
        ],
      },
      {
        kind: "group",
        id: "right-half",
        pattern: "equal-thirds",
        ratio: 0.5,
        children: [
          { kind: "leaf", id: "right-a", contentType: "drawer", ratio: 1 / 3 },
          { kind: "leaf", id: "right-b", contentType: "drawer", ratio: 1 / 3 },
          { kind: "leaf", id: "right-c", contentType: "drawer", ratio: 1 / 3 },
        ],
      },
    ],
  };

  // left=right=1000mm -> doors = 500mm each (300-600 ok), drawers = 333.3mm each (300-800 ok).
  assert.equal(isValidWidthLayout(tree, 2000), true);
});

// §6 "5 sections": left outer + middle group of 3 + right outer.
test("§6 5 sections: equal outer sections with a 3-section middle group", () => {
  const tree: WidthNode = {
    kind: "group",
    id: "cabinet",
    pattern: "equal-outer-free-middle",
    ratio: 1,
    children: [
      { kind: "leaf", id: "left-outer", contentType: "door", ratio: 0.25 },
      {
        kind: "group",
        id: "middle",
        pattern: "equal-thirds",
        ratio: 0.5,
        children: [
          { kind: "leaf", id: "mid-a", contentType: "open", ratio: 1 / 3 },
          { kind: "leaf", id: "mid-b", contentType: "open", ratio: 1 / 3 },
          { kind: "leaf", id: "mid-c", contentType: "open", ratio: 1 / 3 },
        ],
      },
      { kind: "leaf", id: "right-outer", contentType: "door", ratio: 0.25 },
    ],
  };

  // 2400mm total: outers = 600mm each (door max, ok); middle = 1200mm -> each niche = 400mm (ok, 200-600).
  assert.equal(isValidWidthLayout(tree, 2400), true);
});

// §6 "4 sections": half + quarter + quarter, where one quarter is nested into 2 to reach 4 visible leaves.
// This only checks the *structural* (pattern-match) side of validation, not content limits at a specific width.
test("§6 4 sections via half+two-quarters with one quarter split into 2 (structural only)", () => {
  const tree: WidthNode = {
    kind: "group",
    id: "cabinet",
    pattern: "half-plus-two-quarters",
    ratio: 1,
    children: [
      { kind: "leaf", id: "half", contentType: "open", ratio: 0.5 },
      { kind: "leaf", id: "quarter-a", contentType: "open", ratio: 0.25 },
      {
        kind: "group",
        id: "quarter-b-split",
        pattern: "half-split",
        ratio: 0.25,
        children: [
          { kind: "leaf", id: "quarter-b-1", contentType: "open", ratio: 0.5 },
          { kind: "leaf", id: "quarter-b-2", contentType: "open", ratio: 0.5 },
        ],
      },
    ],
  };

  const violations = validateWidthNode(tree, 1000);
  assert.ok(!violations.some((v) => v.reason === "unmatched-pattern"));
});
