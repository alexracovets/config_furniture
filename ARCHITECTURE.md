# Архітектура проекту

Документ описує правила організації коду. Дотримання обовʼязкове.

## Стек

- **Next.js** (App Router) — увага: у цьому проекті нестандартна версія Next.js, перед написанням коду звіряйся з `node_modules/next/dist/docs/`.
- **React Three Fiber (R3F)** + drei — 3D-сцена конфігуратора.
- **Zustand** — глобальний стан.
- **TypeScript** (strict).

## Головні принципи

1. **Atomic Design** для звичайних (2D / DOM) UI-компонентів — у `src/ui/components/`.
2. Конфігуратор (R3F / 3D) живе **в окремій папці** й не змішується з UI.
3. Типи, хуки, стор, brain — кожне у **своїй окремій папці**.
4. Усі імпорти — тільки через **barrel-alias** (напр. `@atoms`), без шляху до конкретного файлу.

## Структура каталогів

```
app/                      # Next.js App Router (роутинг, layout, page) — у корені, поза src
public/                   # статика (favicon.ico, svg, зображення)
data/                     # XML-моделі, catalog.json
src/
├── ui/                   # увесь UI (DOM)
│   ├── components/       #   Atomic Design
│   │   ├── atoms/        #     базові елементи (Button, Input, Icon)
│   │   ├── molecules/    #     комбінації атомів (Field, Card)
│   │   ├── organisms/    #     складені блоки (Header, Sidebar)
│   │   └── templates/    #     компонування сторінок
│   ├── primitives/       #   shadcn/ui примітиви (генеровані)
│   └── styles/           #   globals.css, теми, токени
├── configurator/         # R3F / 3D — ізольовано від UI
│   ├── scene/            #   Canvas, освітлення, камера, controls
│   ├── models/           #   3D-рендерери меблів
│   ├── controls/         #   3D-контроли конфігуратора
│   └── hooks/            #   3D-специфічні хуки
├── brain/                # бізнес-логіка без React/Three (parse, geometry, pricing…)
├── store/                # Zustand-стори
├── hooks/                # загальні React-хуки
├── types/                # TypeScript типи та інтерфейси
├── lib/                  # утиліти, хелпери, константи
└── config/               # конфіги застосунку
```

## Barrel-експорти

Кожна папка має `index.ts`, що реекспортує свій публічний вміст. Імпорт іде через alias папки, **без** довантаження підшляху.

```ts
// ✅ правильно
import { Button, Input } from "@atoms";
import { useCartStore } from "@store";
import type { Furniture } from "@types";

// ❌ неправильно
import { Button } from "@atoms/Button";
import { Button } from "@/ui/components/atoms/Button/Button";
```

Приклад `src/ui/components/atoms/index.ts`:

```ts
export * from "./Button";
export * from "./Input";
export * from "./Icon";
```

## Path-аліаси (`tsconfig.json`)

```jsonc
{
  "compilerOptions": {
    "paths": {
      "@/*":            ["./src/*"],
      "@atoms":         ["./src/ui/components/atoms"],
      "@molecules":     ["./src/ui/components/molecules"],
      "@organisms":     ["./src/ui/components/organisms"],
      "@templates":     ["./src/ui/components/templates"],
      "@ui":            ["./src/ui"],
      "@styles":        ["./src/ui/styles"],
      "@configurator":  ["./src/configurator"],
      "@brain":         ["./src/brain"],
      "@store":         ["./src/store"],
      "@hooks":         ["./src/hooks"],
      "@types":         ["./src/types"],
      "@lib":           ["./src/lib"],
      "@config":        ["./src/config"]
    }
  }
}
```

## Правила іменування

- Папки компонентів — `PascalCase` (`Button/`), решта папок — `camelCase` / `lowercase`.
- Один компонент = одна папка з `index.ts` (barrel) + `Component.tsx` (+ за потреби `Component.types.ts`, стилі, тести).
- Zustand-стори — `use<Name>Store` (`useCartStore`).
- Хуки — `use<Name>`.
- Типи — `PascalCase`; файли типів — `<name>.types.ts`.

## Межі (boundaries)

- `configurator/` **не імпортує** з `ui/components/...` і навпаки; спільне виноситься в `lib/` або `@styles`.
- `atoms` не залежать від `molecules/organisms` (Atomic Design — залежності лише «знизу вгору»).
- Стан — тільки через `@store`; не тримати бізнес-логіку в UI-компонентах.
- `brain/` — чистий TypeScript, без React / Three.js.
