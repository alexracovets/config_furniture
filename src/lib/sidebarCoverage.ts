/**
 * How many CSS pixels of the viewport are covered by the left sidebar.
 * Tracks CSS slide animations (offcanvas left transition), not just open/closed.
 */
export function readLeftSidebarCoveragePx(): number {
  if (typeof document === "undefined") return 0;

  const el =
    document.querySelector<HTMLElement>(
      '[data-sidebar="sidebar"][data-mobile="true"]',
    ) ??
    document.querySelector<HTMLElement>('[data-slot="sidebar-container"]');

  if (!el) return 0;

  const rect = el.getBoundingClientRect();
  const covered =
    Math.min(rect.right, window.innerWidth) - Math.max(rect.left, 0);

  return Math.max(0, covered);
}
