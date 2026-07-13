# MVP Scope (proposed)

> `UPDATED.MVP.md` був порожній. Це запропонований MVP на основі GOALS + STAND + референс-фото.
> Підтвердь / відредагуй — після цього вважаємо контрактом.

## In scope

1. Одна модель: `stand-wood-white-01` (двері | ніша | 2 шухляди).
2. Procedural R3F сцена з LayoutTree (Brain → Eyes).
3. Resize ширини зі snap-патернами зі STAND.pdf + leaf min/max.
4. Висота drawer stack (presets 200/300/400, max 3 rows product-wide).
5. Два color sets + sync UI ↔ 3D.
6. Live pricing (area + edgebanding + fittings + multiplier) у Brain.
7. Undo/Redo + localStorage session.
8. Export manufacturing XML.
9. i18n каркас EN/LT.
10. WooCommerce handoff — stub (`price` + `xml`).

## Out of scope (post-MVP)

- Unreal / photoreal on-demand renders
- Odoo live sync
- Акаунти / cloud save
- Повний Tylko-style onboarding
- Marketing site hero pipeline animation
- Друга+ моделі (архітектура вже дозволяє — лише новий XML)

## Артефакти

- План: `IMPLEMENTATION.PLAN.pdf` / `.md`
- Модель: `data/models/stand-wood-white-01.xml`
- Реєстр: `data/catalog.json`
