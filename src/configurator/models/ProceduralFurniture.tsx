"use client";

import type { RenderMesh } from "@types";

type ProceduralFurnitureProps = {
  modelId: string;
  meshes: RenderMesh[];
};

/** Generic Eyes renderer — draws whatever Brain produced. */
export function ProceduralFurniture({
  modelId,
  meshes,
}: ProceduralFurnitureProps) {
  return (
    <group name={modelId}>
      {meshes.map((mesh) => {
        if (mesh.kind === "box") {
          return (
            <mesh
              key={mesh.meshId}
              name={mesh.meshId}
              position={mesh.position}
              castShadow
              receiveShadow
            >
              <boxGeometry args={mesh.size} />
              <meshStandardMaterial
                color={mesh.color}
                roughness={mesh.roughness}
                metalness={mesh.metalness}
              />
            </mesh>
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
    </group>
  );
}
