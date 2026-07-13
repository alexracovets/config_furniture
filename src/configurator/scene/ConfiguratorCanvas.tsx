"use client";

import { Canvas } from "@react-three/fiber";
import { Suspense } from "react";
import { useConfiguratorView } from "@hooks";
import { Scene } from "./Scene";

export function ConfiguratorCanvas() {
  // Read outside <Canvas>: React context does not cross the r3f renderer boundary.
  const { showDimensions } = useConfiguratorView();

  return (
    <Canvas
      className="h-full w-full touch-none"
      frameloop="always"
      shadows="percentage"
      dpr={[1, 1.75]}
      gl={{
        antialias: true,
        alpha: false,
        powerPreference: "high-performance",
      }}
      camera={{ position: [2.4, 1.15, 2.6], fov: 35, near: 0.1, far: 50 }}
    >
      <Suspense fallback={null}>
        <Scene showDimensions={showDimensions} />
      </Suspense>
    </Canvas>
  );
}
