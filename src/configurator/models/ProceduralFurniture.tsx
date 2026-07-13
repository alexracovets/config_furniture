"use client";

import { useFrame } from "@react-three/fiber";
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type RefObject,
} from "react";
import * as THREE from "three";
import type { RenderMesh } from "@types";

type ProceduralFurnitureProps = {
  modelId: string;
  meshes: RenderMesh[];
};

/** Higher = snappier settle. Frame-rate independent (THREE.MathUtils.damp uses delta). */
const EASE_LAMBDA = 6;
/** How long a removed section keeps rendering while it retracts into its neighbor. */
const EXIT_DURATION_MS = 420;

function damp(current: number, target: number, delta: number): number {
  return THREE.MathUtils.damp(current, target, EASE_LAMBDA, delta);
}

type BoxMesh = Extract<RenderMesh, { kind: "box" }>;

/** Same row/depth band — a real horizontal neighbor, not the top panel or the back. */
const ROW_TOLERANCE_M = 0.05;
/** Width/height a spawning or retracting edge starts/ends at — a seam, not a point. */
const EDGE_EPS = 0.001;

/**
 * Closest other box *on the X axis*, preferring one at roughly the same
 * height/depth (an actual adjacent column, not the top/bottom/back panel
 * which would make the crawl-in read as a vertical jump). Falls back to the
 * nearest by X regardless of row if nothing shares the row.
 */
function nearestColumnNeighbor(
  boxes: BoxMesh[],
  excludeId: string,
  from: [number, number, number],
): BoxMesh | null {
  let bestInRow: BoxMesh | null = null;
  let bestInRowDist = Infinity;
  let bestAny: BoxMesh | null = null;
  let bestAnyDist = Infinity;

  for (const b of boxes) {
    if (b.meshId === excludeId) continue;
    const dx = Math.abs(b.position[0] - from[0]);
    if (dx < bestAnyDist) {
      bestAnyDist = dx;
      bestAny = b;
    }
    const sameRow =
      Math.abs(b.position[1] - from[1]) < ROW_TOLERANCE_M &&
      Math.abs(b.position[2] - from[2]) < ROW_TOLERANCE_M;
    if (sameRow && dx < bestInRowDist) {
      bestInRowDist = dx;
      bestInRow = b;
    }
  }

  return bestInRow ?? bestAny;
}

/** The X of the neighbor's face pointing toward `towardX` — the seam between the two columns. */
function neighborEdgeX(neighbor: BoxMesh, towardX: number): number {
  const dir = Math.sign(towardX - neighbor.position[0]) || 1;
  return neighbor.position[0] + dir * (neighbor.size[0] / 2);
}

type AnimatedBoxProps = {
  meshId: string;
  position: [number, number, number];
  size: [number, number, number];
  color: string;
  roughness: number;
  metalness: number;
  /** Sibling boxes at mount time, used to find a neighbor to crawl out of. */
  siblings: BoxMesh[];
  /** Ref instead of a boolean prop: read only inside an effect, so flipping it
   * after the first commit never counts as a mid-render ref access. */
  skipEnterAnimation: RefObject<boolean>;
};

/**
 * A box that eases toward its new position/size instead of snapping, so
 * switching layout patterns reads as parts sliding into place. Position and
 * scale are driven entirely by useFrame (never as JSX props), so React
 * re-renders update the *target* (via the `target` ref) without fighting
 * the in-flight animation.
 *
 * A brand-new section doesn't scale up from a point in empty space — it
 * spawns at its nearest neighbor's current position/size and eases from
 * there into its own slot, i.e. it visibly crawls out of that neighbor.
 * The parent handles the mirror case (a section disappearing) by re-pointing
 * this component's target at its nearest surviving neighbor before unmounting it.
 */
function AnimatedBox({
  meshId,
  position,
  size,
  color,
  roughness,
  metalness,
  siblings,
  skipEnterAnimation,
}: AnimatedBoxProps) {
  const group = useRef<THREE.Group>(null);
  const target = useRef({ position, size });
  const mounted = useRef(false);

  useLayoutEffect(() => {
    target.current = { position, size };

    const g = group.current;
    if (!g || mounted.current) return;
    mounted.current = true;

    const neighbor = skipEnterAnimation.current
      ? null
      : nearestColumnNeighbor(siblings, meshId, position);

    if (neighbor) {
      // Crawl out of the seam with the neighbor: same height/depth as our
      // own final slot the whole time — only X and width animate.
      const nx = neighborEdgeX(neighbor, position[0]);
      g.position.set(nx, position[1], position[2]);
      g.scale.set(EDGE_EPS, size[1], size[2]);
    } else {
      g.position.set(...position);
      g.scale.set(...size);
    }
    // Sibling list and the skip flag only matter for this one-time mount decision.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [position, size]);

  useFrame((_, delta) => {
    const g = group.current;
    if (!g) return;
    const { position: p, size: s } = target.current;
    g.position.set(
      damp(g.position.x, p[0], delta),
      damp(g.position.y, p[1], delta),
      damp(g.position.z, p[2], delta),
    );
    g.scale.set(
      damp(g.scale.x, s[0], delta),
      damp(g.scale.y, s[1], delta),
      damp(g.scale.z, s[2], delta),
    );
  });

  return (
    <group ref={group} name={meshId}>
      <mesh castShadow receiveShadow>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial
          color={color}
          roughness={roughness}
          metalness={metalness}
        />
      </mesh>
    </group>
  );
}

/** Generic Eyes renderer — draws whatever Brain produced. */
export function ProceduralFurniture({
  modelId,
  meshes,
}: ProceduralFurnitureProps) {
  // True only until the first commit finishes mounting — read solely inside
  // AnimatedBox's own effect, never during render, so mutating it in place
  // here (not via setState) can't trigger a render loop.
  const skipEnterAnimation = useRef(true);
  // Always true: items in the `exiting` list are never "new", so they should
  // never crawl out of a neighbor — they should only retract into one.
  const alwaysSkip = useRef(true);
  const exitTimers = useRef(new Map<string, ReturnType<typeof setTimeout>>());
  // Separate from the `prevMeshes` state (which the render-time block below
  // already advances to `meshes` before this effect runs) — this ref tracks
  // what the timers have actually processed so far.
  const prevMeshesForTimers = useRef<RenderMesh[]>(meshes);
  // Sections removed by a pattern switch, kept mounted briefly while they
  // retract into their nearest surviving neighbor instead of popping away.
  const [exiting, setExiting] = useState<{ mesh: BoxMesh; retract: BoxMesh }[]>(
    [],
  );
  const [prevMeshes, setPrevMeshes] = useState<RenderMesh[]>(meshes);

  useEffect(() => {
    skipEnterAnimation.current = false;
    const timers = exitTimers.current;
    return () => {
      for (const timer of timers.values()) clearTimeout(timer);
    };
  }, []);

  // Derived state during render (React's documented pattern for "adjust
  // state when a prop changes" — not an effect). This matters here: an
  // effect runs one render *after* `meshes` already drops a meshId, so the
  // AnimatedBox would fully unmount, then remount straight into its shrunk
  // retract size with no animation (it just vanished) — and a divider
  // computing its own neighbor mid-way through that gap could pick the wrong
  // one, detaching it from the section it should be tracking. Computing the
  // exit list in the same render that first omits the meshId keeps the same
  // component instance mounted throughout, so it only ever gets a new target.
  let liveExiting = exiting;
  if (meshes !== prevMeshes) {
    const currentIds = new Set(meshes.map((m) => m.meshId));
    const currentBoxes = meshes.filter((m): m is BoxMesh => m.kind === "box");
    const removedBoxes = prevMeshes.filter(
      (m): m is BoxMesh => m.kind === "box" && !currentIds.has(m.meshId),
    );

    if (removedBoxes.length > 0) {
      const stillPending = exiting.filter((e) => !currentIds.has(e.mesh.meshId));
      const newlyExiting = removedBoxes
        .filter((m) => !stillPending.some((e) => e.mesh.meshId === m.meshId))
        .map((mesh) => {
          const neighbor = nearestColumnNeighbor(
            currentBoxes,
            mesh.meshId,
            mesh.position,
          );
          if (!neighbor) return null;
          // Retract into the seam with the neighbor: height/depth stay put,
          // only X and width animate toward zero — a horizontal hide, not a pop.
          const nx = neighborEdgeX(neighbor, mesh.position[0]);
          const retract: BoxMesh = {
            ...mesh,
            position: [nx, mesh.position[1], mesh.position[2]],
            size: [EDGE_EPS, mesh.size[1], mesh.size[2]],
          };
          return { mesh, retract };
        })
        .filter((e): e is { mesh: BoxMesh; retract: BoxMesh } => e !== null);
      liveExiting = [...stillPending, ...newlyExiting];
    } else {
      // A section that was exiting reappeared (e.g. rapid pattern switching) — drop it from the exit queue.
      const filtered = exiting.filter((e) => !currentIds.has(e.mesh.meshId));
      liveExiting = filtered.length === exiting.length ? exiting : filtered;
    }

    setExiting(liveExiting);
    setPrevMeshes(meshes);
  }

  // Timer bookkeeping (a genuine side effect) mirrors the same removal
  // detection so evicted entries actually leave `exiting` once settled.
  useEffect(() => {
    const currentIds = new Set(meshes.map((m) => m.meshId));
    const removedIds = prevMeshesForTimers.current
      .filter((m): m is BoxMesh => m.kind === "box" && !currentIds.has(m.meshId))
      .map((m) => m.meshId);

    for (const id of removedIds) {
      const prevTimer = exitTimers.current.get(id);
      if (prevTimer) clearTimeout(prevTimer);
      const timer = setTimeout(() => {
        setExiting((prev) => prev.filter((e) => e.mesh.meshId !== id));
        exitTimers.current.delete(id);
      }, EXIT_DURATION_MS);
      exitTimers.current.set(id, timer);
    }

    prevMeshesForTimers.current = meshes;
  }, [meshes]);

  const liveBoxes = meshes.filter((m): m is BoxMesh => m.kind === "box");

  return (
    <group name={modelId}>
      {meshes.map((mesh) => {
        if (mesh.kind === "box") {
          return (
            <AnimatedBox
              key={mesh.meshId}
              meshId={mesh.meshId}
              position={mesh.position}
              size={mesh.size}
              color={mesh.color}
              roughness={mesh.roughness}
              metalness={mesh.metalness}
              siblings={liveBoxes}
              skipEnterAnimation={skipEnterAnimation}
            />
          );
        }

        return (
          <mesh
            key={mesh.meshId}
            name={mesh.meshId}
            position={mesh.position}
            castShadow
            receiveShadow
          >
            <cylinderGeometry
              args={[
                mesh.radiusTop,
                mesh.radiusBottom,
                mesh.height,
                mesh.radialSegments ?? 16,
              ]}
            />
            <meshStandardMaterial
              color={mesh.color}
              roughness={mesh.roughness}
              metalness={mesh.metalness}
            />
          </mesh>
        );
      })}

      {liveExiting.map(({ mesh, retract }) => (
        <AnimatedBox
          key={mesh.meshId}
          meshId={mesh.meshId}
          position={retract.position}
          size={retract.size}
          color={mesh.color}
          roughness={mesh.roughness}
          metalness={mesh.metalness}
          siblings={liveBoxes}
          skipEnterAnimation={alwaysSkip}
        />
      ))}
    </group>
  );
}
