# Архітектура проекту

Документ описує правила організації коду. Дотримання обовʼязкове.

## Стек

- **Next.js** (App Router) — увага: у цьому проекті нестандартна версія Next.js, перед написанням коду звіряйся з `node_modules/next/dist/docs/`.
- **shadcn/ui** — базові UI-примітиви.
- **React Three Fiber (R3F)** + drei — 3D-сцена конфігуратора.
- **Zustand** — глобальний стан.
- **TypeScript** (strict).

## Головні принципи

1. **Atomic Design** для звичайних (2D / DOM) компонентів.
2. Конфігуратор (R3F / 3D) живе **в окремій папці** й не змішується з atomic-компонентами.
3. Типи, хуки, стор, стилі та ін. — кожне у **своїй окремій папці**.
4. Усі імпорти — тільки через **barrel-alias** (напр. `@atoms`), без шляху до конкретного файлу.

## Структура каталогів

```
app/                      # Next.js App Router (роутинг, layout, page) — у корені, поза src
public/                   # статика (favicon.ico, svg, зображення)
src/
├── components/           # Atomic Design — звичайні DOM-компоненти
│   ├── atoms/            #   базові елементи (Button, Input, Icon)
│   ├── molecules/        #   комбінації атомів (Field, Card)
│   ├── organisms/        #   складені блоки (Header, Sidebar)
│   └── templates/        #   компонування сторінок
├── ui/                   # shadcn/ui примітиви (генеровані)
├── configurator/         # R3F / 3D — ізольовано від atomic
│   ├── scene/            #   Canvas, освітлення, камера, controls
│   ├── models/           #   3D-моделі меблів
│   ├── controls/         #   UI-контроли конфігуратора
│   └── hooks/            #   3D-специфічні хуки
├── store/                # Zustand-стори
├── hooks/                # загальні React-хуки
├── types/                # TypeScript типи та інтерфейси
├── styles/               # глобальні стилі, теми, токени (globals.css тут, не в app)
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
import { Button } from "@/components/atoms/Button/Button";
```

Приклад `src/components/atoms/index.ts`:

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
      "@atoms":         ["./src/components/atoms"],
      "@molecules":     ["./src/components/molecules"],
      "@organisms":     ["./src/components/organisms"],
      "@templates":     ["./src/components/templates"],
      "@ui":            ["./src/ui"],
      "@configurator":  ["./src/configurator"],
      "@store":         ["./src/store"],
      "@hooks":         ["./src/hooks"],
      "@types":         ["./src/types"],
      "@styles":        ["./src/styles"],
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

- `configurator/` **не імпортує** з `components/atoms|molecules|...` і навпаки; спільне виноситься в `ui/` або `lib/`.
- `atoms` не залежать від `molecules/organisms` (Atomic Design — залежності лише «знизу вгору»).
- Стан — тільки через `@store`; не тримати бізнес-логіку в компонентах.
