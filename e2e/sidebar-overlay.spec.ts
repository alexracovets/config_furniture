import { expect, type Locator, type Page, test } from "@playwright/test";

type Box = {
  x: number;
  y: number;
  width: number;
  height: number;
};

async function boxOf(locator: Locator): Promise<Box> {
  const box = await locator.boundingBox();
  if (!box) throw new Error("Element has no bounding box");
  return box;
}

function assertBoxUnchanged(before: Box, after: Box, label: string) {
  expect(after.x, `${label} x`).toBeCloseTo(before.x, 0);
  expect(after.y, `${label} y`).toBeCloseTo(before.y, 0);
  expect(after.width, `${label} width`).toBeCloseTo(before.width, 0);
  expect(after.height, `${label} height`).toBeCloseTo(before.height, 0);
}

async function waitForConfigurator(page: Page) {
  page.on("pageerror", (err) => {
    console.error("[pageerror]", err.message);
  });
  page.on("console", (msg) => {
    if (msg.type() === "error") console.error("[console.error]", msg.text());
  });

  await page.goto("/");
  await expect(page.getByTestId("configurator-canvas-root")).toBeVisible();
  await expect(page.locator("canvas").first()).toBeVisible({ timeout: 45_000 });

  // Wait until scene paints something other than clear color
  await expect
    .poll(async () => hasSceneContent(page), { timeout: 20_000 })
    .toBe(true);

  await page.waitForTimeout(200);
}

async function setSidebarOpen(page: Page, open: boolean) {
  const desktopSidebar = page.locator(
    '[data-slot="sidebar-container"]:not([data-mobile="true"])',
  );
  const trigger = page.getByTestId("configurator-sidebar-trigger");

  const isOpen = async () => {
    const state = await page
      .locator('[data-slot="sidebar"][data-side="left"]')
      .first()
      .getAttribute("data-state");
    return state === "expanded";
  };

  if ((await isOpen()) === open) return;

  await trigger.click();
  await expect.poll(async () => isOpen(), { timeout: 5_000 }).toBe(open);

  if (open) {
    await expect(desktopSidebar).toBeVisible();
  }

  await page.waitForTimeout(400);
}

/** True if canvas has non-background pixels (model / floor painted). */
async function hasSceneContent(page: Page) {
  return page.locator("canvas").first().evaluate((node) => {
    const canvas = node as HTMLCanvasElement;
    const ctx = document.createElement("canvas").getContext("2d");
    if (!ctx) return false;
    const probe = ctx.canvas;
    probe.width = canvas.clientWidth;
    probe.height = canvas.clientHeight;
    ctx.drawImage(canvas, 0, 0, probe.width, probe.height);
    const { data } = ctx.getImageData(0, 0, probe.width, probe.height);

    let nonBg = 0;
    for (let i = 0; i < data.length; i += 16) {
      const r = data[i]!;
      const g = data[i + 1]!;
      const b = data[i + 2]!;
      // clear / fog approx #e8e6e1
      if (Math.abs(r - 232) > 18 || Math.abs(g - 230) > 18 || Math.abs(b - 225) > 18) {
        nonBg += 1;
      }
      if (nonBg > 40) return true;
    }
    return false;
  });
}

/**
 * Horizontal center of mass of non-background pixels inside the visible region
 * (to the right of the sidebar). Returns null if not enough content.
 */
async function visibleContentCenterX(
  page: Page,
  visibleLeft: number,
): Promise<number | null> {
  return page.locator("canvas").first().evaluate((node, left) => {
    const canvas = node as HTMLCanvasElement;
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    const ctx = document.createElement("canvas").getContext("2d");
    if (!ctx) return null;

    const probe = ctx.canvas;
    probe.width = width;
    probe.height = height;
    ctx.drawImage(canvas, 0, 0, width, height);
    const { data } = ctx.getImageData(0, 0, width, height);

    const startX = Math.max(0, Math.floor(left));
    let weighted = 0;
    let weight = 0;

    for (let y = 0; y < height; y += 2) {
      for (let x = startX; x < width; x += 2) {
        const i = (y * width + x) * 4;
        const r = data[i]!;
        const g = data[i + 1]!;
        const b = data[i + 2]!;
        const isBg =
          Math.abs(r - 232) <= 18 &&
          Math.abs(g - 230) <= 18 &&
          Math.abs(b - 225) <= 18;
        if (isBg) continue;
        weighted += x;
        weight += 1;
      }
    }

    if (weight < 80) return null;
    return weighted / weight;
  }, visibleLeft);
}

test.describe("Configurator sidebar overlay", () => {
  test("canvas DOM box does not shift when sidebar opens/closes", async ({
    page,
  }) => {
    await waitForConfigurator(page);

    const canvasRoot = page.getByTestId("configurator-canvas-root");
    const canvas = page.locator("canvas").first();

    await setSidebarOpen(page, false);
    const rootClosed = await boxOf(canvasRoot);
    const canvasClosed = await boxOf(canvas);

    expect(rootClosed.x).toBeCloseTo(0, 0);
    expect(rootClosed.y).toBeCloseTo(0, 0);
    expect(rootClosed.width).toBeGreaterThan(1000);
    expect(rootClosed.height).toBeGreaterThan(700);

    await setSidebarOpen(page, true);
    const rootOpen = await boxOf(canvasRoot);
    const canvasOpen = await boxOf(canvas);

    assertBoxUnchanged(rootClosed, rootOpen, "canvas-root");
    assertBoxUnchanged(canvasClosed, canvasOpen, "webgl-canvas");

    await setSidebarOpen(page, false);
    const rootReclosed = await boxOf(canvasRoot);
    const canvasReclosed = await boxOf(canvas);

    assertBoxUnchanged(rootClosed, rootReclosed, "canvas-root reclosed");
    assertBoxUnchanged(canvasClosed, canvasReclosed, "webgl-canvas reclosed");
  });

  test("sidebar overlays canvas instead of pushing layout", async ({
    page,
  }) => {
    await waitForConfigurator(page);
    await setSidebarOpen(page, true);

    const canvasRoot = page.getByTestId("configurator-canvas-root");
    const sidebar = page.locator('[data-slot="sidebar-container"]').first();
    const gap = page.locator('[data-slot="sidebar-gap"]').first();

    const canvasBox = await boxOf(canvasRoot);
    const sidebarBox = await boxOf(sidebar);
    const gapBox = await gap.boundingBox();

    expect(canvasBox.x).toBeCloseTo(0, 0);
    expect(canvasBox.width).toBeGreaterThanOrEqual(1400);

    expect(sidebarBox.x).toBeCloseTo(0, 0);
    expect(sidebarBox.width).toBeGreaterThan(200);
    expect(sidebarBox.x + sidebarBox.width).toBeLessThan(canvasBox.width);

    expect(gapBox?.width ?? 0).toBeLessThanOrEqual(1);
  });

  test("opening sidebar does not change canvas backing store size", async ({
    page,
  }) => {
    await waitForConfigurator(page);
    await setSidebarOpen(page, false);

    const readCanvasBuffer = async () =>
      page.locator("canvas").first().evaluate((node) => {
        const canvas = node as HTMLCanvasElement;
        return {
          width: canvas.width,
          height: canvas.height,
          clientWidth: canvas.clientWidth,
          clientHeight: canvas.clientHeight,
        };
      });

    const closed = await readCanvasBuffer();
    await setSidebarOpen(page, true);
    const open = await readCanvasBuffer();

    expect(open.clientWidth).toBe(closed.clientWidth);
    expect(open.clientHeight).toBe(closed.clientHeight);
    expect(open.width).toBe(closed.width);
    expect(open.height).toBe(closed.height);
  });

  test("model stays visually centered in the visible area when sidebar opens", async ({
    page,
  }) => {
    await waitForConfigurator(page);

    const canvas = page.locator("canvas").first();
    const sidebar = page.locator('[data-slot="sidebar-container"]').first();

    await setSidebarOpen(page, false);
    const closedBox = await boxOf(canvas);
    const closedCenter = await visibleContentCenterX(page, 0);
    expect(closedCenter).not.toBeNull();

    const closedVisibleCenter = closedBox.width / 2;
    expect(Math.abs(closedCenter! - closedVisibleCenter)).toBeLessThan(
      closedBox.width * 0.12,
    );

    await setSidebarOpen(page, true);
    const sidebarBox = await boxOf(sidebar);
    const openBox = await boxOf(canvas);
    assertBoxUnchanged(closedBox, openBox, "canvas while checking center");

    const visibleLeft = sidebarBox.width;
    const openCenter = await visibleContentCenterX(page, visibleLeft);
    expect(openCenter).not.toBeNull();

    const visibleWidth = openBox.width - visibleLeft;
    const expectedCenter = visibleLeft + visibleWidth / 2;

    // This is the real "scene shift" assertion — content must track the safe area center
    expect(
      Math.abs(openCenter! - expectedCenter),
      `content center ${openCenter} vs visible center ${expectedCenter}`,
    ).toBeLessThan(visibleWidth * 0.12);
  });
});
