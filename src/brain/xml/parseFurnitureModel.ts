import { XMLParser } from "fast-xml-parser";
import type {
  ColorSet,
  ContentType,
  FurnitureModel,
  LayoutColumn,
  LayoutGroup,
  LayoutSection,
  MaterialDef,
  StructurePart,
} from "@types";

const parser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: "",
  trimValues: true,
});

function asArray<T>(value: T | T[] | undefined | null): T[] {
  if (value == null) return [];
  return Array.isArray(value) ? value : [value];
}

function num(value: unknown, fallback = 0): number {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

function str(value: unknown, fallback = ""): string {
  return value == null ? fallback : String(value);
}

function columnOrderKey(id: string): number {
  const match = id.match(/^[SG](\d+)/i);
  return match ? Number(match[1]) : Number.MAX_SAFE_INTEGER;
}

function parseSection(raw: Record<string, unknown>): LayoutSection {
  return {
    kind: "section",
    id: str(raw.id),
    role: str(raw.role),
    contentType: str(raw.contentType, "open") as ContentType,
    widthRatio: num(raw.widthRatio, 1),
    widthMm: raw.widthMm != null ? num(raw.widthMm) : undefined,
    heightRatio: raw.heightRatio != null ? num(raw.heightRatio) : undefined,
    heightMm: raw.heightMm != null ? num(raw.heightMm) : undefined,
  };
}

function parseGroup(raw: Record<string, unknown>): LayoutGroup {
  const rowsNode = (raw.Rows ?? {}) as Record<string, unknown>;
  const sections = asArray(rowsNode.Section as Record<string, unknown>[]).map(
    parseSection,
  );

  return {
    kind: "group",
    id: str(raw.id),
    role: str(raw.role),
    widthRatio: num(raw.widthRatio, 1),
    widthMm: raw.widthMm != null ? num(raw.widthMm) : undefined,
    pattern: raw.pattern != null ? str(raw.pattern) : undefined,
    rows: sections,
  };
}

function parseColumns(raw: Record<string, unknown>): LayoutColumn[] {
  const sections = asArray(raw.Section as Record<string, unknown>[]).map(
    parseSection,
  );
  const groups = asArray(raw.Group as Record<string, unknown>[]).map(parseGroup);

  return [...sections, ...groups].sort(
    (a, b) => columnOrderKey(a.id) - columnOrderKey(b.id),
  );
}

function parsePart(raw: Record<string, unknown>): StructurePart {
  return {
    id: str(raw.id),
    meshId: str(raw.meshId),
    materialRef: str(raw.materialRef),
    sectionRef: raw.sectionRef != null ? str(raw.sectionRef) : undefined,
  };
}

function parseColorSets(raw: Record<string, unknown>): {
  sets: ColorSet[];
  defaultId: string;
} {
  const sets = asArray(raw.ColorSet as Record<string, unknown>[]).map((set) => {
    const slots = asArray(set.Slot as Record<string, unknown>[]).reduce<
      Record<string, string>
    >((acc, slot) => {
      acc[str(slot.role)] = str(slot.materialRef);
      return acc;
    }, {});

    return {
      id: str(set.id),
      name: str(set.name),
      slots,
    };
  });

  return {
    sets,
    defaultId: str(raw.default, sets[0]?.id ?? ""),
  };
}

/**
 * Pure Brain parser: furniture catalog XML → FurnitureModel.
 * Does not touch Three.js / React.
 */
export function parseFurnitureModelXml(xml: string): FurnitureModel {
  const doc = parser.parse(xml) as {
    FurnitureModel?: Record<string, unknown>;
  };

  const root = doc.FurnitureModel;
  if (!root) {
    throw new Error("Invalid model XML: missing <FurnitureModel>");
  }

  const dimensionsRaw = (root.Dimensions ?? {}) as Record<string, unknown>;
  const widthNode = (dimensionsRaw.Width ?? {}) as Record<string, unknown>;
  const heightNode = (dimensionsRaw.Height ?? {}) as Record<string, unknown>;
  const depthNode = (dimensionsRaw.Depth ?? {}) as Record<string, unknown>;
  const panelNode = (dimensionsRaw.PanelThickness ?? {}) as Record<
    string,
    unknown
  >;
  const backNode = (dimensionsRaw.BackPanelThickness ?? {}) as Record<
    string,
    unknown
  >;
  const revealNode = (dimensionsRaw.RevealGap ?? {}) as Record<string, unknown>;

  const panelThickness = num(panelNode.default, 18);

  const layoutRaw = (root.Layout ?? {}) as Record<string, unknown>;
  const columnsRaw = (layoutRaw.Columns ?? {}) as Record<string, unknown>;

  const structureRaw = (root.Structure ?? {}) as Record<string, unknown>;
  const carcassRaw = (structureRaw.Carcass ?? {}) as Record<string, unknown>;
  const frontsRaw = (structureRaw.Fronts ?? {}) as Record<string, unknown>;
  const baseRaw = (structureRaw.Base ?? {}) as Record<string, unknown>;
  const legsRaw = (baseRaw.Legs ?? {}) as Record<string, unknown>;
  const legHeightRaw = (baseRaw.LegHeight ?? {}) as Record<string, unknown>;

  const colorSetsRaw = (root.ColorSets ?? {}) as Record<string, unknown>;
  const { sets: colorSets, defaultId: defaultColorSetId } =
    parseColorSets(colorSetsRaw);

  const materialsRaw = (root.Materials ?? {}) as Record<string, unknown>;
  const materials: MaterialDef[] = asArray(
    materialsRaw.Material as Record<string, unknown>[],
  ).map((m) => ({
    id: str(m.id),
    type: str(m.type),
    finish: str(m.finish),
    code: str(m.code),
    label: str(m.label),
  }));

  const renderRaw = (root.Render ?? {}) as Record<string, unknown>;
  const cameraRaw = (renderRaw.Camera ?? {}) as Record<string, unknown>;

  return {
    id: str(root.id),
    schemaVersion: str(root.schemaVersion, "1.0"),
    category: str(root.category),
    family: str(root.family),
    dimensions: {
      unit: "mm",
      width: num(widthNode.default),
      height: num(heightNode.default),
      depth: num(depthNode.default),
      panelThickness,
      backThickness: num(backNode.default, 8),
      revealGap: num(revealNode.default, 2),
      frontThickness: panelThickness,
    },
    layout: {
      pattern: str(columnsRaw.pattern, "equalSplit"),
      columns: parseColumns(columnsRaw),
    },
    structure: {
      carcass: asArray(carcassRaw.Part as Record<string, unknown>[]).map(
        parsePart,
      ),
      fronts: asArray(frontsRaw.Part as Record<string, unknown>[]).map(
        parsePart,
      ),
      base: {
        type: str(baseRaw.type, "metal-frame-legs"),
        framePart: baseRaw.Part
          ? parsePart(baseRaw.Part as Record<string, unknown>)
          : undefined,
        legCount: num(legsRaw.count, 4),
        legShape: str(legsRaw.shape, "cylinder"),
        legInsetMm: num(legsRaw.insetMm, 25),
        legHeightMm: num(legHeightRaw.defaultMm, 120),
        legs: asArray(legsRaw.Leg as Record<string, unknown>[]).map((leg) => ({
          id: str(leg.id),
          meshId: str(leg.meshId),
          materialRef: str(leg.materialRef),
          footMaterialRef:
            leg.footMaterialRef != null
              ? str(leg.footMaterialRef)
              : undefined,
        })),
      },
    },
    colorSets,
    defaultColorSetId,
    materials,
    cameraDistance:
      cameraRaw.defaultDistance != null
        ? num(cameraRaw.defaultDistance)
        : undefined,
  };
}
