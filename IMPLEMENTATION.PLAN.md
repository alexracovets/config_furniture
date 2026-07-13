# 3D Cabinet Configurator — План реалізації

Версія: 1.0 · Дата: 2026-07-13  
Джерела: UPDATED.GOALS.md · UPDATED.STAND.pdf · UPDATED.MVP.md (порожній) · ARCHITECTURE.md

---

## 1. Що кажуть документи vs поточний проєкт

### UPDATED.GOALS.md — візія продукту
- Конфігуратор у стилі Tylko: бібліотека моделей → 3D кастомізація → ціна → кошик.
- Headless: Next.js + config.json (згодом Odoo); WordPress = лише оплата.
- Brain vs Eyes: логіка (розміри, constraints, pricing, XML) окремо від Three.js.
- Checkout: ціна + XML у WooCommerce; webhook → fulfillment/Odoo.
- Color sets (не довільний колір панелей), i18n LT/EN, undo/redo, session save.

### UPDATED.STAND.pdf — канон розмірів
- Layout = дерево груп/секцій, не flat масив ширин.
- Snap-патерни: halves/thirds/quarters, equal outer + free middle, nested groups.
- Width limits: open 200–600, door 300–600, drawer 300–800 mm.
- Height: max 3 rows; drawer front 200–400; presets 200/300/400; max row 1000 mm.

### UPDATED.MVP.md
- Файл порожній — MVP scope нижче виведений з GOALS + STAND + референс-фото.

### Поточний репозиторій
- Єскелет Next.js 16 + ARCHITECTURE.md (Atomic + `@configurator`).
- Немає R3F/Zustand/shadcn у package.json — тільки Next/React/Tailwind.
- `app/page.tsx` = дефолтний шаблон create-next-app.
- Прототип з Vercel (згаданий у GOALS) у цей репо ще не перенесений.

### Референс-модель №1 (фото)
Тумба: двері зліва | відкрита ніша по центру | 2 шухляди справа; світле дерево + білі фасади + білі металеві ніжки.  
XML: `data/models/stand-wood-white-01.xml` + реєстр `data/catalog.json`.

---

## 2. Цільова архітектура (R3F + Brain/Eyes)

```
data/
  catalog.json              # master config (матеріали, ліміти, список моделей)
  models/*.xml              # шаблони моделей (легко додавати нові)

src/
  brain/                    # THE BRAIN — чистий TS, без React/Three
    layout/                 # LayoutTree, snap, validate width/height
    pricing/                # area + edgebanding + fittings + multipliers
    xml/                    # parse model XML + export manufacturing XML
    constraints/            # content-type min/max

  store/                    # Zustand: config state, history (undo/redo), session

  configurator/             # THE EYES — лише рендер
    scene/                  # Canvas, lights, camera, controls
    models/                 # procedural / GLTF parts mapped by meshId
    controls/               # 3D gizmo dividers (UI events → store → brain)

  components/               # Atomic Design UI (DOM)
  lib/                      # i18n, persist, woo handoff client
```

Правила:
1. Eyes ніколи не рахує ціну / не валідує snap / не збирає XML.
2. Store тримає лише serializable state; Brain — pure functions.
3. Нова модель = новий XML + рядок у catalog.json, без переписування ядра.
4. Межі з ARCHITECTURE.md: `configurator/` ↔ `components/` не імпортують одне одного.

R3F-канони:
- Один `<Canvas>` + declarative scene graph.
- Геометрія з LayoutTree (instanced panels де можливо).
- `Suspense` + preload текстур; DPR clamp для weak GPU.
- Роздільники ресайзу — DOM/R3F controls, які лише емітять intent у store.

---

## 3. MVP (запропонований scope)

Поки `UPDATED.MVP.md` порожній — пропонований MVP:

1. Каталог: 1 модель (stand-wood-white-01).
2. 3D procedural тумба з layout tree (door | niche | drawers).
3. Resize ширини з snap + leaf validation (STAND).
4. Висота: 1–2 rows у drawer stack, presets.
5. Color set switching (2 набори).
6. Live pricing (спрощена формула з config).
7. Undo/Redo + localStorage session.
8. Export manufacturing XML (клієнтський download / console).
9. i18n EN/LT каркас.
10. Woo handoff — stub endpoint (після MVP).

Поза MVP: Unreal renders, Odoo sync, акаунт, onboarding Tylko-level, hero animation site-wide.

---

## 4. Задачі (етапи)

### Phase 0 — Foundation
- [ ] P0.1 Встановити deps: R3F, drei, three, zustand, zod, i18n
- [ ] P0.2 Підключити shadcn/ui за ARCHITECTURE.md
- [ ] P0.3 Розширити `src/brain/`, `src/types/`, aliases у tsconfig
- [ ] P0.4 Завантажувач catalog.json + parse model XML
- [x] P0.5 Unit-тести на pure brain (snap + limits) — `node --test`, див. `src/brain/layout/*.test.ts`

### Phase 1 — Brain: Layout
- [x] P1.1 Типи LayoutTree (Group | Section leaf) — `src/brain/layout/types.ts` (WidthNode/WidthGroup/WidthLeaf)
- [x] P1.2 Init equal split у parent group — `initEqualSplit()`
- [x] P1.3 Patterns engine (approved patterns зі STAND) — `patterns.ts` (`matchWidthPattern`, реалізовано: equal-split/half-split/thirds/quarters/outer-free-middle/half+2quarters/half-locked-nested). Ще не покрито: drag→snap candidate generation (§8 step 2), grouping-стратегія для 5+ секцій.
- [x] P1.4 Width validation за contentType — `validateLayout.ts` (`validateWidthNode`, рекурсивно, з `widthLimits.ts`)
- [ ] P1.5 Height engine (max 3 rows, presets 200/300/400)
- [ ] P1.6 Revalidate при зміні content type

### Phase 2 — Eyes: R3F модель №1
- [ ] P2.1 Canvas scene (lights, OrbitControls, env)
- [ ] P2.2 Procedural carcass з LayoutTree → meshes
- [ ] P2.3 Fronts: door, niche, drawer fronts + reveals
- [ ] P2.4 Base: frame + 4 legs + feet
- [ ] P2.5 Матеріали / текстури + sync color set
- [ ] P2.6 Performance: DPR, frustum, reuse geometries

### Phase 3 — State & UI
- [ ] P3.1 Zustand store + temporal/history undo-redo
- [ ] P3.2 Session persist (localStorage)
- [ ] P3.3 DOM controls: width/depth/height, color sets
- [ ] P3.4 Divider drag → brain snap → store
- [ ] P3.5 Live price display
- [ ] P3.6 i18n toggle EN/LT

### Phase 4 — Pricing & XML export
- [ ] P4.1 Pricing engine (area + edge + fittings + multiplier)
- [ ] P4.2 Manufacturing XML serializer (order payload)
- [ ] P4.3 Download / preview XML у UI
- [ ] P4.4 Зберегти shareable URL state (base64/query)

### Phase 5 — Commerce boundary
- [ ] P5.1 Woo REST stub: { price, xml }
- [ ] P5.2 Forced custom line item contract
- [ ] P5.3 Webhook contract doc для Odoo
- [ ] P5.4 E2E happy path (mock)

### Phase 6 — Product polish
- [ ] P6.1 Mobile layout / touch resize
- [ ] P6.2 Onboarding tooltips (мінімум)
- [ ] P6.3 FAQ + empty states
- [ ] P6.4 Друга модель XML (напр. fluted/gold) без змін ядра

---

## 5. Порядок роботи (рекомендований)

1. Phase 0 → 1 (тести brain першими — найменший ризик)
2. Phase 2 паралельно з UI skeleton (P3.3 без drag)
3. Підключити drag (P3.4) коли snap стабільний
4. Pricing + XML (Phase 4)
5. Woo stub (Phase 5) коли XML schema затверджена клієнтом

Блокер для клієнта: фінальний manufacturing XML template (згаданий у GOALS) — зараз є стартовий schema у `stand-wood-white-01.xml`; потрібне підтвердження полів під виробництво.

---

## 6. Критерії готовності MVP

- Модель відкривається з catalog/XML без хардкоду розмірів у React.
- Resize ніколи не лишає invalid layout (STAND acceptance).
- Зміна color set оновлює 3D і UI одночасно.
- Ціна перераховується на кожну валідну зміну.
- Undo/Redo і reload вкладки відновлюють конфіг.
- Export XML містить sections, sizes, materials, fittings hooks.
- Lighthouse / mid-range laptop: стабільні 30+ FPS у сцені.

---

## 7. Файли артефактів цього етапу

| Файл | Призначення |
|------|-------------|
| data/models/stand-wood-white-01.xml | Перша модель |
| data/catalog.json | Реєстр + глобальні ліміти |
| IMPLEMENTATION.PLAN.pdf | Цей план |
| UPDATED.MVP.md | Заповнити підтвердженим MVP після ревʼю |
