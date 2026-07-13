"use client";

import { useEffect, useState } from "react";
import {
  buildProceduralMeshes,
  modelCenterY,
  parseFurnitureModelXml,
} from "@brain";
import type { FurnitureModel, RenderMesh } from "@types";

type Status = "idle" | "loading" | "ready" | "error";

type UseFurnitureModelResult = {
  status: Status;
  model: FurnitureModel | null;
  meshes: RenderMesh[];
  centerY: number;
  error: string | null;
};

export function useFurnitureModel(modelId: string): UseFurnitureModelResult {
  const [status, setStatus] = useState<Status>("idle");
  const [model, setModel] = useState<FurnitureModel | null>(null);
  const [meshes, setMeshes] = useState<RenderMesh[]>([]);
  const [centerY, setCenterY] = useState(0.35);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setStatus("loading");
      setError(null);

      try {
        const res = await fetch(`/api/models/${modelId}`, {
          cache: "no-store",
        });
        if (!res.ok) {
          throw new Error(`Failed to load model XML (${res.status})`);
        }

        const xml = await res.text();
        const parsed = parseFurnitureModelXml(xml);
        const built = buildProceduralMeshes(parsed);

        if (cancelled) return;

        setModel(parsed);
        setMeshes(built);
        setCenterY(modelCenterY(parsed));
        setStatus("ready");
      } catch (err) {
        if (cancelled) return;
        setModel(null);
        setMeshes([]);
        setError(err instanceof Error ? err.message : "Unknown error");
        setStatus("error");
      }
    }

    void load();

    return () => {
      cancelled = true;
    };
  }, [modelId]);

  return { status, model, meshes, centerY, error };
}
