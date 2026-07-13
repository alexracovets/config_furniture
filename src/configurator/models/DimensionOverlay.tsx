"use client";

import { Line, Text } from "@react-three/drei";
import { Suspense } from "react";
import type { DimensionAnnotation } from "@types";

const LINE_COLOR = "#8f8d89";
const BADGE_PRIMARY = "#787672";
const BADGE_SECONDARY = "#8a8884";

const BADGE_HEIGHT_M = 0.026;
const BADGE_PAD_M = 0.014;
const FONT_SIZE_M = 0.016;
const BADGE_DEPTH_M = 0.004;

type BadgeProps = {
  annotation: DimensionAnnotation;
};

/** Real 3D badge (not screen-space): sits flush on the dimension line's plane,
 * so it rotates and scales with the model instead of billboarding to the camera. */
function Badge({ annotation }: BadgeProps) {
  const text = String(annotation.valueCm);
  // Rough monospace-ish width estimate; good enough for 2-3 digit values.
  const width = Math.max(
    text.length * FONT_SIZE_M * 0.62 + BADGE_PAD_M * 2,
    BADGE_HEIGHT_M,
  );
  const color =
    annotation.emphasis === "primary" ? BADGE_PRIMARY : BADGE_SECONDARY;

  return (
    <group position={annotation.labelPosition}>
      {/* Plain box — RoundedBox with radius ≈ half-depth produces degenerate
          ExtrudeGeometry and can lose the WebGL context. */}
      <mesh>
        <boxGeometry args={[width, BADGE_HEIGHT_M, BADGE_DEPTH_M]} />
        <meshBasicMaterial color={color} transparent opacity={0.88} />
      </mesh>
      <Text
        position={[0, 0, BADGE_DEPTH_M / 2 + 0.0005]}
        fontSize={FONT_SIZE_M}
        color="#ffffff"
        anchorX="center"
        anchorY="middle"
      >
        {text}
      </Text>
    </group>
  );
}

type DimensionOverlayProps = {
  annotations: DimensionAnnotation[];
};

/** Eyes renderer for Brain-computed dimension callouts. */
export function DimensionOverlay({ annotations }: DimensionOverlayProps) {
  return (
    <group name="DimensionOverlay">
      {annotations.map((a) => (
        <group key={a.id} name={a.id}>
          {a.segments.map((seg, i) => (
            <Line
              key={i}
              points={[seg.start, seg.end]}
              color={LINE_COLOR}
              lineWidth={1}
              transparent
              opacity={0.9}
            />
          ))}
          {!a.hideLabel && (
            <Suspense fallback={null}>
              <Badge annotation={a} />
            </Suspense>
          )}
        </group>
      ))}
    </group>
  );
}
