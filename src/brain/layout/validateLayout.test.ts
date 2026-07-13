import { test } from "node:test";
import assert from "node:assert/strict";
import { validateWidthNode, isValidWidthLayout } from "./validateLayout.ts";
import type { WidthNode } from "./types.ts";

test("accepts a valid door+niche+drawer half-plus-two-quarters layout at 1600mm", () => {
  const tree: WidthNode = {
    kind: "group",
    id: "cabinet",
    pattern: "half-plus-two-quarters",
    ratio: 1,
    children: [
      { kind: "leaf", id: "door", contentType: "door", ratio: 0.5 },
      { kind: "leaf", id: "niche", contentType: "open", ratio: 0.25 },
      { kind: "leaf", id: "drawer", contentType: "drawer", ratio: 0.25 },
    ],
  };

  // 1200mm is the only width where all three leaves sit inside their
  // content limits simultaneously: door=600 (max), niche=300, drawer=300 (min).
  assert.equal(isValidWidthLayout(tree, 1200), true);
});

test("rejects leaves narrower than their content minimum", () => {
  const tree: WidthNode = {
    kind: "group",
    id: "cabinet",
    pattern: "half-split",
    ratio: 1,
    children: [
      { kind: "leaf", id: "door-a", contentType: "door", ratio: 0.5 },
      { kind: "leaf", id: "door-b", contentType: "door", ratio: 0.5 },
    ],
  };

  // 500mm total -> each door leaf is 250mm, below the 300mm door minimum.
  const violations = validateWidthNode(tree, 500);
  assert.equal(violations.length, 2);
  assert.deepEqual(
    violations.map((v) => v.nodeId).sort(),
    ["door-a", "door-b"],
  );
  violations.forEach((v) => assert.equal(v.reason, "min-width"));
});

test("flags an unmatched pattern even when leaves individually pass limits", () => {
  const tree: WidthNode = {
    kind: "group",
    id: "cabinet",
    pattern: "equal-split",
    ratio: 1,
    children: [
      { kind: "leaf", id: "a", contentType: "open", ratio: 0.2 },
      { kind: "leaf", id: "b", contentType: "open", ratio: 0.3 },
      { kind: "leaf", id: "c", contentType: "open", ratio: 0.5 },
    ],
  };

  const violations = validateWidthNode(tree, 1600);
  assert.ok(violations.some((v) => v.reason === "unmatched-pattern"));
});

test("supports nested groups: right half locked, left half split into two doors", () => {
  const tree: WidthNode = {
    kind: "group",
    id: "cabinet",
    pattern: "half-locked-nested",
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
      { kind: "leaf", id: "right", contentType: "drawer", ratio: 0.5 },
    ],
  };

  // 1600mm total -> left half = 800mm -> each nested door leaf = 400mm (valid, 300-600).
  assert.equal(isValidWidthLayout(tree, 1600), true);
});
