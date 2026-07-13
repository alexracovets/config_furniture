"use client";

import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  buildDimensionAnnotations,
  buildProceduralMeshes,
  initEqualSplit,
  modelCenterY,
  parseFurnitureModelXml,
  validateWidthNode,
  WIDTH_PATTERNS,
  type LayoutViolation,
  type WidthNode,
  type WidthPatternName,
} from "@brain";
import type {
  DimensionAnnotation,
  FurnitureModel,
  LayoutColumn,
  RenderMesh,
} from "@types";

const DEFAULT_MODEL_ID = "stand-wood-white-01";

type Status = "idle" | "loading" | "ready" | "error";

/** Groups in the current XML schema stack drawer rows — treat as a drawer leaf for width validation. */
function columnToWidthNode(col: LayoutColumn): WidthNode {
  if (col.kind === "section") {
    return {
      kind: "leaf",
      id: col.id,
      contentType: col.contentType,
      ratio: col.widthRatio,
    };
  }
  return { kind: "leaf", id: col.id, contentType: "drawer", ratio: col.widthRatio };
}

function ratiosForPattern(name: WidthPatternName, count: number): number[] {
  if (name === "equal-split") return initEqualSplit(count);
  return WIDTH_PATTERNS[name].ratios();
}

/**
 * The XML only seeds the *initial* layout. Any approved pattern is choosable
 * regardless of the count the XML happened to start with — picking a
 * 4-section pattern on a 3-column model grows the column count instead of
 * being rejected. Content types are carried over by index; new slots default
 * to "open" (the widest-tolerance content type).
 */
function rebuildColumnsForPattern(
  existing: LayoutColumn[],
  pattern: WidthPatternName,
): LayoutColumn[] {
  const counts = WIDTH_PATTERNS[pattern].childCount;
  const count =
    pattern === "equal-split"
      ? existing.length
      : Array.isArray(counts)
        ? (counts[0] ?? existing.length)
        : counts;
  const ratios = ratiosForPattern(pattern, count);

  return ratios.map((widthRatio, i) => {
    const source = existing[i];
    if (source) {
      return { ...source, widthRatio };
    }
    return {
      kind: "section" as const,
      id: `section-${i}`,
      role: `section-${i}`,
      contentType: "open" as const,
      widthRatio,
    };
  });
}

/** Every approved pattern (STAND.pdf §5) is always selectable — the XML's original count is just a starting point. */
function allWidthPatterns(): WidthPatternName[] {
  return Object.keys(WIDTH_PATTERNS) as WidthPatternName[];
}

type ConfiguratorModelState = {
  status: Status;
  error: string | null;
  /** Model as parsed from XML — used only to seed the initial layout, never re-imposed afterwards. */
  model: FurnitureModel | null;
  /** Live model: XML seed with the selected pattern's structure applied — section count is free to differ from the XML. */
  effectiveModel: FurnitureModel | null;
  meshes: RenderMesh[];
  centerY: number;
  dimensionAnnotations: DimensionAnnotation[];
  availablePatterns: WidthPatternName[];
  selectedPatternId: WidthPatternName | null;
  setSelectedPatternId: (id: WidthPatternName | null) => void;
  violations: LayoutViolation[];
};

const ConfiguratorModelContext = createContext<ConfiguratorModelState | null>(
  null,
);

export function ConfiguratorModelProvider({
  children,
}: {
  children: ReactNode;
}) {
  const [status, setStatus] = useState<Status>("idle");
  const [model, setModel] = useState<FurnitureModel | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [selectedPatternId, setSelectedPatternId] =
    useState<WidthPatternName | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setStatus("loading");
      setError(null);

      try {
        const res = await fetch(`/api/models/${DEFAULT_MODEL_ID}`, {
          cache: "no-store",
        });
        if (!res.ok) {
          throw new Error(`Failed to load model XML (${res.status})`);
        }
        const xml = await res.text();
        const parsed = parseFurnitureModelXml(xml);
        if (cancelled) return;
        setModel(parsed);
        setStatus("ready");
      } catch (err) {
        if (cancelled) return;
        setModel(null);
        setError(err instanceof Error ? err.message : "Unknown error");
        setStatus("error");
      }
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, []);

  const availablePatterns = useMemo(() => allWidthPatterns(), []);

  const effectiveModel = useMemo<FurnitureModel | null>(() => {
    if (!model) return null;
    if (!selectedPatternId) return model;

    return {
      ...model,
      layout: {
        ...model.layout,
        pattern: selectedPatternId,
        columns: rebuildColumnsForPattern(
          model.layout.columns,
          selectedPatternId,
        ),
      },
    };
  }, [model, selectedPatternId]);

  const meshes = useMemo(
    () => (effectiveModel ? buildProceduralMeshes(effectiveModel) : []),
    [effectiveModel],
  );

  const centerY = effectiveModel ? modelCenterY(effectiveModel) : 0.35;

  const dimensionAnnotations = useMemo(
    () => (effectiveModel ? buildDimensionAnnotations(effectiveModel) : []),
    [effectiveModel],
  );

  const violations = useMemo(() => {
    if (!effectiveModel) return [];
    const tree: WidthNode = {
      kind: "group",
      id: "cabinet",
      pattern: (effectiveModel.layout.pattern as WidthPatternName) ?? "equal-split",
      ratio: 1,
      children: effectiveModel.layout.columns.map(columnToWidthNode),
    };
    return validateWidthNode(tree, effectiveModel.dimensions.width);
  }, [effectiveModel]);

  const value: ConfiguratorModelState = {
    status,
    error,
    model,
    effectiveModel,
    meshes,
    centerY,
    dimensionAnnotations,
    availablePatterns,
    selectedPatternId,
    setSelectedPatternId,
    violations,
  };

  return (
    <ConfiguratorModelContext.Provider value={value}>
      {children}
    </ConfiguratorModelContext.Provider>
  );
}

export function useConfiguratorModel(): ConfiguratorModelState {
  const ctx = useContext(ConfiguratorModelContext);
  if (!ctx) {
    throw new Error(
      "useConfiguratorModel must be used within ConfiguratorModelProvider",
    );
  }
  return ctx;
}
