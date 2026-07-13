"use client";

import { ContactShadows, Environment, OrbitControls } from "@react-three/drei";
import { Suspense } from "react";
import type { DimensionAnnotation, FurnitureModel, RenderMesh } from "@types";
import { DimensionOverlay, ProceduralFurniture } from "../models";
import { CameraSafeArea } from "./CameraSafeArea";

const SCENE_BG = "#e8e6e1";

type SceneProps = {
  status: "idle" | "loading" | "ready" | "error";
  model: FurnitureModel | null;
  meshes: RenderMesh[];
  centerY: number;
  dimensionAnnotations: DimensionAnnotation[];
  showDimensions?: boolean;
};

/** Scene graph: lighting, controls, model meshes. No business logic — model/meshes come from Brain via props. */
export function Scene({
  status,
  model,
  meshes,
  centerY,
  dimensionAnnotations,
  showDimensions = false,
}: SceneProps) {
  return (
    <>
      <CameraSafeArea />

      <color attach="background" args={[SCENE_BG]} />
      <fog attach="fog" args={[SCENE_BG, 8, 18]} />

      <ambientLight intensity={0.45} />
      <directionalLight
        castShadow
        position={[4, 6, 3]}
        intensity={1.15}
        shadow-mapSize={[2048, 2048]}
        shadow-camera-far={20}
        shadow-camera-left={-4}
        shadow-camera-right={4}
        shadow-camera-top={4}
        shadow-camera-bottom={-4}
      />
      <directionalLight position={[-3, 2, -2]} intensity={0.35} />

      {/* Environment suspends while HDR loads — keep it isolated so the rest of the scene stays visible. */}
      <Suspense fallback={null}>
        <Environment preset="apartment" environmentIntensity={0.35} />
      </Suspense>

      <OrbitControls
        makeDefault
        target={[0, centerY, 0]}
        minPolarAngle={0.2}
        maxPolarAngle={Math.PI / 2 - 0.05}
        minDistance={1.2}
        maxDistance={6}
        enablePan={false}
      />

      {status === "ready" && model && (
        <>
          <ProceduralFurniture modelId={model.id} meshes={meshes} />
          {showDimensions && (
            <Suspense fallback={null}>
              <DimensionOverlay annotations={dimensionAnnotations} />
            </Suspense>
          )}
        </>
      )}

      <ContactShadows
        position={[0, 0.001, 0]}
        opacity={0.45}
        scale={6}
        blur={2.5}
        far={4}
      />
    </>
  );
}
