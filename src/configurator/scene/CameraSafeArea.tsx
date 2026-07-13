"use client";

import { useFrame } from "@react-three/fiber";
import { readLeftSidebarCoveragePx } from "@lib";
import type { PerspectiveCamera } from "three";

type ManualPerspectiveCamera = PerspectiveCamera & { manual?: boolean };

export function CameraSafeArea() {
  useFrame((state) => {
    const cam = state.camera as ManualPerspectiveCamera;
    if (!cam.isPerspectiveCamera) return;

    const { gl, size } = state;
    const leftCss = Math.max(
      0,
      Math.min(readLeftSidebarCoveragePx(), size.width - 1),
    );
    const viewWidthCss = Math.max(1, size.width - leftCss);
    const dpr = gl.getPixelRatio();

    cam.manual = true;
    cam.clearViewOffset();
    cam.aspect = viewWidthCss / size.height;
    cam.updateProjectionMatrix();

    const left = Math.round(leftCss * dpr);
    const viewWidth = Math.round(viewWidthCss * dpr);
    const height = Math.round(size.height * dpr);

    if (leftCss > 0.5) {
      gl.setViewport(left, 0, viewWidth, height);
      gl.setScissor(left, 0, viewWidth, height);
      gl.setScissorTest(true);
    } else {
      gl.setScissorTest(false);
      gl.setViewport(0, 0, Math.round(size.width * dpr), height);
    }
  }, -1);

  return null;
}
