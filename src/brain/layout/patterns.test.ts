import { test } from "node:test";
import assert from "node:assert/strict";
import { initEqualSplit, matchWidthPattern } from "./patterns.ts";

test("initEqualSplit produces N equal ratios summing to 1", () => {
  for (const count of [1, 2, 3, 4, 5]) {
    const ratios = initEqualSplit(count);
    assert.equal(ratios.length, count);
    assert.ok(
      Math.abs(ratios.reduce((a, b) => a + b, 0) - 1) < 1e-9,
      `count=${count} should sum to 1`,
    );
    ratios.forEach((r) => assert.equal(r, 1 / count));
  }
});

test("matchWidthPattern recognizes equal-split", () => {
  assert.equal(matchWidthPattern([1]), "equal-split");
  assert.equal(matchWidthPattern([0.5, 0.5]), "equal-split");
  assert.equal(matchWidthPattern([1 / 3, 1 / 3, 1 / 3]), "equal-split");
});

test("matchWidthPattern recognizes half-plus-two-quarters and its mirror", () => {
  assert.equal(matchWidthPattern([0.5, 0.25, 0.25]), "half-plus-two-quarters");
  assert.equal(matchWidthPattern([0.25, 0.25, 0.5]), "two-quarters-plus-half");
});

test("matchWidthPattern recognizes equal-outer-free-middle for any middle ratio", () => {
  assert.equal(matchWidthPattern([0.3, 0.4, 0.3]), "equal-outer-free-middle");
  assert.equal(matchWidthPattern([0.1, 0.8, 0.1]), "equal-outer-free-middle");
});

test("matchWidthPattern rejects an unapproved asymmetric shape", () => {
  assert.equal(matchWidthPattern([0.2, 0.3, 0.5]), null);
});
