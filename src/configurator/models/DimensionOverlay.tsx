"use client";

import { Line, RoundedBox, Text } from "@react-three/drei";
import type { DimensionAnnotation } from "@types";

const LINE_COLOR = "#8f8d89";
const BADGE_PRIMARY = "#787672";
const BADGE_SECONDARY = "#8a8884";

const BADGE_HEIGHT_M = 0.026;
const BADGE_PAD_M = 0.014;
const FONT_SIZE_M = 0.016;
// Must stay >= BADGE_HEIGHT_M so the pill radius (height/2) never exceeds
// half the box depth — RoundedBoxGeometry produces degenerate/NaN vertices
// (and can crash the WebGL context) when radius > min(width, height, depth) / 2.
const BADGE_DEPTH_M = BADGE_HEIGHT_M;
const BADGE_RADIUS_M = BADGE_HEIGHT_M / 2;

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
    BADGE_DEPTH_M,
  );
  const color =
    annotation.emphasis === "primary" ? BADGE_PRIMARY : BADGE_SECONDARY;

  return (
    <group position={annotation.labelPosition}>
      <RoundedBox
        args={[width, BADGE_HEIGHT_M, BADGE_DEPTH_M]}
        radius={BADGE_RADIUS_M}
        smoothness={2}
      >
        <meshBasicMaterial color={color} transparent opacity={0.88} />
      </RoundedBox>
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
          {!a.hideLabel && <Badge annotation={a} />}
        </group>
      ))}
    </group>
  );
}
