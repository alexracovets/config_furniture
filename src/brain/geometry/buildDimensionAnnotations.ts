import type { DimensionAnnotation, FurnitureModel, Vec3 } from "@types";

const MM = 0.001;
/** Gap between the model and a dimension line. */
const LINE_OFFSET_M = 0.06;
/** Half-length of the perpendicular end ticks. */
const TICK_M = 0.018;
/** Badges float slightly in front of the fronts to avoid z-fighting. */
const BADGE_Z_OFFSET_M = 0.012;

function toCm(mm: number): number {
  return Math.round(mm / 10);
}

/**
 * Brain → Eyes contract: dimension callouts ("tape measure") for a model.
 * Mirrors the column math of buildProceduralMeshes so badges land on sections.
 */
export function buildDimensionAnnotations(
  model: FurnitureModel,
): DimensionAnnotation[] {
  const { dimensions: dim, layout, structure } = model;

  const W = dim.width * MM;
  const H = dim.height * MM;
  const D = dim.depth * MM;
  const t = dim.panelThickness * MM;
  const legHeight = structure.base.legHeightMm * MM;
  const bodyY = legHeight;
  const totalH = bodyY + H;
  const innerW = W - 2 * t;
  const innerHMm = dim.height - 2 * dim.panelThickness;
  const innerH = innerHMm * MM;
  const zFront = D / 2;
  const zBadge = zFront + BADGE_Z_OFFSET_M;

  // Same split as buildProceduralMeshes.
  const ratios = layout.columns.map((col) => col.widthRatio);
  const ratioSum = ratios.reduce((a, b) => a + b, 0) || 1;
  const dividerCount = Math.max(layout.columns.length - 1, 0);
  const usableW = innerW - dividerCount * t;
  const colWidths = ratios.map((r) => (usableW * r) / ratioSum);

  const colCenters: number[] = [];
  let cursor = -W / 2 + t;
  for (let i = 0; i < colWidths.length; i++) {
    colCenters.push(cursor + colWidths[i]! / 2);
    cursor += colWidths[i]! + (i < dividerCount ? t : 0);
  }

  const annotations: DimensionAnnotation[] = [];

  const widthY = totalH + LINE_OFFSET_M;
  annotations.push({
    id: "overall-width",
    valueCm: toCm(dim.width),
    labelPosition: [0, widthY, zFront] as Vec3,
    segments: [
      { start: [-W / 2, widthY, zFront], end: [W / 2, widthY, zFront] },
      {
        start: [-W / 2, widthY - TICK_M, zFront],
        end: [-W / 2, widthY + TICK_M, zFront],
      },
      {
        start: [W / 2, widthY - TICK_M, zFront],
        end: [W / 2, widthY + TICK_M, zFront],
      },
    ],
    emphasis: "primary",
  });

  const heightX = W / 2 + LINE_OFFSET_M;
  annotations.push({
    id: "overall-height",
    valueCm: toCm(structure.base.legHeightMm + dim.height),
    labelPosition: [heightX, totalH / 2, zFront] as Vec3,
    segments: [
      { start: [heightX, 0, zFront], end: [heightX, totalH, zFront] },
      {
        start: [heightX - TICK_M, 0, zFront],
        end: [heightX + TICK_M, 0, zFront],
      },
      {
        start: [heightX - TICK_M, totalH, zFront],
        end: [heightX + TICK_M, totalH, zFront],
      },
    ],
    emphasis: "primary",
  });

  // Bottom-edge width badges, one per section, tied to the front-bottom edge
  // with a tick at each column seam — mirrors the reference "tape measure" row.
  const bottomY = bodyY - LINE_OFFSET_M * 0.6;
  const seamXs = new Set<number>([-W / 2, W / 2]);

  layout.columns.forEach((col, i) => {
    const widthCm = toCm(colWidths[i]! / MM);
    const cx = colCenters[i]!;
    const left = cx - colWidths[i]! / 2;
    const right = cx + colWidths[i]! / 2;
    seamXs.add(left);
    seamXs.add(right);

    annotations.push({
      id: `section-width-${col.id}`,
      valueCm: widthCm,
      labelPosition: [cx, bottomY, zFront] as Vec3,
      segments: [
        { start: [left, bottomY, zFront], end: [right, bottomY, zFront] },
      ],
      emphasis: "secondary",
    });
  });

  seamXs.forEach((x) => {
    annotations.push({
      id: `seam-tick-${x.toFixed(4)}`,
      valueCm: 0,
      labelPosition: [x, bottomY, zFront] as Vec3,
      segments: [
        {
          start: [x, bottomY - TICK_M, zFront],
          end: [x, bottomY + TICK_M, zFront],
        },
      ],
      emphasis: "secondary",
      hideLabel: true,
    });
  });

  return annotations;
}
