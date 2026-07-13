import type { FurnitureModel, RenderMesh } from "@types";

const MM = 0.001;

/** Placeholder hex until textures arrive — keyed by material id from XML. */
const MATERIAL_PREVIEW: Record<string, { color: string; roughness: number; metalness: number }> = {
  "mat.wood.body": { color: "#cbb79a", roughness: 0.7, metalness: 0 },
  "mat.front.white": { color: "#f2f2f0", roughness: 0.55, metalness: 0 },
  "mat.front.anthracite": { color: "#3a3a3a", roughness: 0.55, metalness: 0 },
  "mat.metal.white": { color: "#e6e6e6", roughness: 0.4, metalness: 0.25 },
  "mat.metal.black": { color: "#2a2a2a", roughness: 0.4, metalness: 0.25 },
  "mat.foot.black": { color: "#1c1c1c", roughness: 0.8, metalness: 0 },
};

const FALLBACK_MAT = { color: "#cccccc", roughness: 0.7, metalness: 0 };

/** Visual-only defaults when XML omits cylinder detailing. */
const LEG_RADIUS_MM = 12;
const FOOT_HEIGHT_MM = 8;
const FOOT_RADIUS_MM = 10;
const FRAME_THICKNESS_M = 0.006;

function splitByRatios(total: number, ratios: number[]) {
  const sum = ratios.reduce((a, b) => a + b, 0) || 1;
  return ratios.map((r) => (total * r) / sum);
}

function mat(materialRef: string) {
  return MATERIAL_PREVIEW[materialRef] ?? FALLBACK_MAT;
}

/**
 * Brain → Eyes contract: turn parsed FurnitureModel into meter-space meshes.
 * Layout tree + dimensions drive sizes; Structure meshIds name the parts.
 */
export function buildProceduralMeshes(model: FurnitureModel): RenderMesh[] {
  const { dimensions: dim, layout, structure } = model;
  const colorSet =
    model.colorSets.find((s) => s.id === model.defaultColorSetId) ??
    model.colorSets[0];

  const bodyMat = mat(colorSet?.slots.body ?? "mat.wood.body");
  const frontMat = mat(colorSet?.slots.front ?? "mat.front.white");
  const metalMat = mat(colorSet?.slots.metal ?? "mat.metal.white");
  const footMat = mat(colorSet?.slots.foot ?? "mat.foot.black");
  const nicheMat = { ...bodyMat, color: "#c4ae8f" };

  const W = dim.width * MM;
  const H = dim.height * MM;
  const D = dim.depth * MM;
  const t = dim.panelThickness * MM;
  const backT = dim.backThickness * MM;
  const gap = dim.revealGap * MM;
  const frontT = dim.frontThickness * MM;
  const legHeight = structure.base.legHeightMm * MM;
  const legInset = structure.base.legInsetMm * MM;
  const legRadius = LEG_RADIUS_MM * MM;
  const footHeight = FOOT_HEIGHT_MM * MM;
  const footRadius = FOOT_RADIUS_MM * MM;

  const bodyY = legHeight;
  const innerW = W - 2 * t;
  const innerH = H - 2 * t;

  const ratios = layout.columns.map((col) => col.widthRatio);
  const dividerCount = Math.max(layout.columns.length - 1, 0);
  const usableW = innerW - dividerCount * t;
  const colWidths = splitByRatios(usableW, ratios);

  const colCenters: number[] = [];
  let cursor = -W / 2 + t;
  for (let i = 0; i < colWidths.length; i++) {
    colCenters.push(cursor + colWidths[i]! / 2);
    cursor += colWidths[i]! + (i < dividerCount ? t : 0);
  }

  const meshes: RenderMesh[] = [];

  const pushBox = (
    meshId: string,
    size: [number, number, number],
    position: [number, number, number],
    m: { color: string; roughness: number; metalness: number },
  ) => {
    meshes.push({
      kind: "box",
      meshId,
      size,
      position,
      color: m.color,
      roughness: m.roughness,
      metalness: m.metalness,
    });
  };

  const carcassById = Object.fromEntries(
    structure.carcass.map((p) => [p.id, p]),
  );

  pushBox(
    carcassById.bottom?.meshId ?? "Bottom_Panel",
    [W, t, D],
    [0, bodyY + t / 2, 0],
    bodyMat,
  );
  pushBox(
    carcassById.top?.meshId ?? "Top_Panel",
    [W, t, D],
    [0, bodyY + H - t / 2, 0],
    bodyMat,
  );
  pushBox(
    carcassById["side-left"]?.meshId ?? "Side_L",
    [t, innerH, D],
    [-W / 2 + t / 2, bodyY + t + innerH / 2, 0],
    bodyMat,
  );
  pushBox(
    carcassById["side-right"]?.meshId ?? "Side_R",
    [t, innerH, D],
    [W / 2 - t / 2, bodyY + t + innerH / 2, 0],
    bodyMat,
  );
  pushBox(
    carcassById.back?.meshId ?? "Back_Panel",
    [innerW, innerH, backT],
    [0, bodyY + t + innerH / 2, -D / 2 + backT / 2],
    nicheMat,
  );

  for (let i = 0; i < dividerCount; i++) {
    const x =
      -W / 2 +
      t +
      colWidths.slice(0, i + 1).reduce((a, b) => a + b, 0) +
      i * t +
      t / 2;
    const part =
      i === 0
        ? carcassById["divider-left"]
        : i === 1
          ? carcassById["divider-right"]
          : undefined;
    pushBox(
      part?.meshId ?? `Divider_${i}`,
      [t, innerH, D - backT],
      [x, bodyY + t + innerH / 2, backT / 2],
      bodyMat,
    );
  }

  const frontZ = D / 2 - frontT / 2;
  const frontH = innerH - 2 * gap;
  const frontY = bodyY + t + gap + frontH / 2;

  layout.columns.forEach((col, colIndex) => {
    const width = colWidths[colIndex]!;
    const cx = colCenters[colIndex]!;

    if (col.kind === "section" && col.contentType === "open") {
      pushBox(
        `Niche_Floor_${col.id}`,
        [width - gap * 2, 0.002, D - backT - frontT],
        [cx, bodyY + t + 0.001, (backT - frontT) / 2],
        nicheMat,
      );
      return;
    }

    if (col.kind === "section" && col.contentType === "door") {
      const front = structure.fronts.find((f) => f.sectionRef === col.id);
      pushBox(
        front?.meshId ?? `Door_${col.id}`,
        [width - 2 * gap, frontH, frontT],
        [cx, frontY, frontZ],
        frontMat,
      );
      return;
    }

    if (col.kind === "group") {
      const rowRatios = col.rows.map((r) => r.heightRatio ?? 1);
      const rowHs = splitByRatios(
        frontH - gap * Math.max(col.rows.length - 1, 0),
        rowRatios,
      );

      // XML order = top → bottom
      let topCursor = bodyY + t + gap + frontH;
      for (let r = 0; r < col.rows.length; r++) {
        const row = col.rows[r]!;
        const h = rowHs[r]!;
        const y = topCursor - h / 2;
        topCursor -= h + gap;

        const front = structure.fronts.find((f) => f.sectionRef === row.id);
        pushBox(
          front?.meshId ?? `Drawer_${row.id}`,
          [width - 2 * gap, h, frontT],
          [cx, y, frontZ],
          frontMat,
        );
      }
    }
  });

  const frame = structure.base.framePart;
  pushBox(
    frame?.meshId ?? "Support_Frame",
    [W - legInset, FRAME_THICKNESS_M, D - legInset],
    [0, bodyY - FRAME_THICKNESS_M / 2, 0],
    metalMat,
  );

  const legPositions: [number, number, number][] = [
    [-W / 2 + legInset, 0, D / 2 - legInset],
    [W / 2 - legInset, 0, D / 2 - legInset],
    [-W / 2 + legInset, 0, -D / 2 + legInset],
    [W / 2 - legInset, 0, -D / 2 + legInset],
  ];

  structure.base.legs.forEach((leg, i) => {
    const pos = legPositions[i];
    if (!pos) return;
    const [x, , z] = pos;
    const shaftH = Math.max(legHeight - footHeight, 0.01);

    meshes.push({
      kind: "cylinder",
      meshId: `${leg.meshId}_shaft`,
      radiusTop: legRadius,
      radiusBottom: legRadius,
      height: shaftH,
      position: [x, footHeight + shaftH / 2, z],
      color: metalMat.color,
      roughness: metalMat.roughness,
      metalness: metalMat.metalness,
      radialSegments: 16,
    });

    meshes.push({
      kind: "cylinder",
      meshId: `${leg.meshId}_foot`,
      radiusTop: footRadius,
      radiusBottom: footRadius,
      height: footHeight,
      position: [x, footHeight / 2, z],
      color: footMat.color,
      roughness: footMat.roughness,
      metalness: footMat.metalness,
      radialSegments: 16,
    });
  });

  return meshes;
}

export function modelCenterY(model: FurnitureModel): number {
  const leg = model.structure.base.legHeightMm * MM;
  const h = model.dimensions.height * MM;
  return leg + h / 2;
}
