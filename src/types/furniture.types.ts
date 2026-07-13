export type Vec3 = [number, number, number];

export type ContentType = "door" | "open" | "drawer";

export type FurnitureDimensions = {
  unit: "mm";
  width: number;
  height: number;
  depth: number;
  panelThickness: number;
  backThickness: number;
  revealGap: number;
  /** Front panel thickness — defaults to panelThickness when omitted in XML */
  frontThickness: number;
};

export type LayoutSection = {
  kind: "section";
  id: string;
  role: string;
  contentType: ContentType;
  widthRatio: number;
  widthMm?: number;
  heightRatio?: number;
  heightMm?: number;
};

export type LayoutGroup = {
  kind: "group";
  id: string;
  role: string;
  widthRatio: number;
  widthMm?: number;
  pattern?: string;
  rows: LayoutSection[];
};

export type LayoutColumn = LayoutSection | LayoutGroup;

export type LayoutTree = {
  pattern: string;
  columns: LayoutColumn[];
};

export type StructurePart = {
  id: string;
  meshId: string;
  materialRef: string;
  sectionRef?: string;
};

export type FurnitureBase = {
  type: string;
  framePart?: StructurePart;
  legCount: number;
  legShape: "cylinder" | string;
  legInsetMm: number;
  legHeightMm: number;
  legs: Array<{
    id: string;
    meshId: string;
    materialRef: string;
    footMaterialRef?: string;
  }>;
};

export type FurnitureStructure = {
  carcass: StructurePart[];
  fronts: StructurePart[];
  base: FurnitureBase;
};

export type ColorSet = {
  id: string;
  name: string;
  slots: Record<string, string>;
};

export type MaterialDef = {
  id: string;
  type: string;
  finish: string;
  code: string;
  label: string;
};

export type FurnitureModel = {
  id: string;
  schemaVersion: string;
  category: string;
  family: string;
  dimensions: FurnitureDimensions;
  layout: LayoutTree;
  structure: FurnitureStructure;
  colorSets: ColorSet[];
  defaultColorSetId: string;
  materials: MaterialDef[];
  cameraDistance?: number;
};

/** One straight segment of a dimension ("tape measure") line, meter space. */
export type DimensionSegment = {
  start: Vec3;
  end: Vec3;
};

/** Serializable dimension callout produced by Brain for Eyes to draw. */
export type DimensionAnnotation = {
  id: string;
  /** Value shown in the badge, centimeters. */
  valueCm: number;
  /** Badge anchor point, meter space. */
  labelPosition: Vec3;
  /** Dimension line segments (main line + end ticks); empty for badge-only callouts. */
  segments: DimensionSegment[];
  /** primary = overall dims (line + badge), secondary = per-section badges. */
  emphasis: "primary" | "secondary";
  /** Line-only callouts (e.g. seam ticks) skip the value badge. */
  hideLabel?: boolean;
};

/** Serializable mesh list produced by Brain for Eyes to draw. */
export type RenderMesh =
  | {
      kind: "box";
      meshId: string;
      size: Vec3;
      position: Vec3;
      color: string;
      roughness: number;
      metalness: number;
    }
  | {
      kind: "cylinder";
      meshId: string;
      radiusTop: number;
      radiusBottom: number;
      height: number;
      position: Vec3;
      color: string;
      roughness: number;
      metalness: number;
      radialSegments?: number;
    };
