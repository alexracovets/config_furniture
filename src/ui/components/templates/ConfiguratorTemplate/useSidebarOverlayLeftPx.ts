"use client";

import { readLeftSidebarCoveragePx } from "@lib";
import { useSyncExternalStore } from "react";

/**
 * Live left-sidebar coverage in CSS px (follows offcanvas slide each frame).
 * Notifies React only when the rounded pixel value changes.
 */
export function useSidebarOverlayLeftPx() {
  return useSyncExternalStore(subscribeCoverage, getCoverageSnapshot, () => 0);
}

let latestCoverage = 0;
const listeners = new Set<() => void>();
let rafId = 0;
let subscribed = false;

function getCoverageSnapshot() {
  return latestCoverage;
}

function pump() {
  const next = Math.round(readLeftSidebarCoveragePx());
  if (next !== latestCoverage) {
    latestCoverage = next;
    listeners.forEach((listener) => listener());
  }
  rafId = requestAnimationFrame(pump);
}

function subscribeCoverage(onStoreChange: () => void) {
  listeners.add(onStoreChange);

  if (!subscribed) {
    subscribed = true;
    latestCoverage = Math.round(readLeftSidebarCoveragePx());
    rafId = requestAnimationFrame(pump);
  }

  return () => {
    listeners.delete(onStoreChange);
    if (listeners.size === 0 && subscribed) {
      subscribed = false;
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
  };
}
