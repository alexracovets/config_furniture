# Catalog models (XML)

Кожна модель = окремий XML у цій папці + запис у `../catalog.json`.

## Pipeline

```
XML  →  GET /api/models/:id  →  parseFurnitureModelXml (Brain)
     →  buildProceduralMeshes (Brain)  →  ProceduralFurniture (Eyes / R3F)
```

## Додати нову модель

1. Скопіюй `stand-wood-white-01.xml` → `<новий-id>.xml`
2. Зміни `FurnitureModel/@id`, `Meta`, `Dimensions`, `Layout`, `Structure`, `ColorSets`
3. Додай запис у `catalog.json` → `models[]`
4. Підстав `modelId` у сцені / сторі (поки дефолт `stand-wood-white-01`)

Колонки в Layout сортуються за id (`S1…`, `S2…`, `G3…`).
