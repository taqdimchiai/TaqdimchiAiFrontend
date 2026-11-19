---
description: Loyiha skeletini yaratish (Vite + React + TS + Tailwind v4 + TanStack Query + i18n + api qatlami)
allowed-tools: Read, Write, Edit, Glob, Grep, Bash(npm:*), Bash(npx:*), Bash(node:*), Bash(git status:*)
---

Bu repoda hali kod yo'q. `CLAUDE.md` dagi stek va papka tuzilmasi bo'yicha
skelet yarat. Qo'shimcha istak: $ARGUMENTS

1. `package.json` (Vite, React 19, TypeScript strict + `noUncheckedIndexedAccess`,
   `@tanstack/react-query`, `react-router-dom` v7, `tailwindcss` v4 +
   `@tailwindcss/vite`, `lucide-react`, `sonner`; dev: `vitest`,
   `@testing-library/react`, `jsdom`, `eslint` + `typescript-eslint` +
   `eslint-plugin-react-hooks`, `prettier`). Skriptlar: `dev`, `build`,
   `preview`, `typecheck`, `lint`, `format`, `test`, `sync-api`.
   Versiyalarni o'rnatishda `npm install` aniqlaydi — o'zing o'ylab topma.
2. `vite.config.ts`: `@/` → `src/`, port 5173, `/api` → `VITE_API_PROXY`
   (default `http://localhost:8000`) proxy. `.env.example` (`VITE_API_PROXY`,
   `VITE_API_BASE`). `.prettierrc`: `semi: false`, `singleQuote: true`, `printWidth: 100`.
3. `src/styles/tokens.css`: `.claude/rules/ui.md` dagi tokenlar (light `:root`,
   dark `[data-theme=dark]` va `prefers-color-scheme`), `@theme` bilan Tailwind
   sinflariga (`bg-surface`, `text-ink-muted`, `bg-brand`, `rounded-lg`=28px …).
   `index.html` da Onest (Google Fonts 400/500/700), `lang` tilga qarab.
4. `src/i18n/`: `uz.ts` (asos, tipi kalitlarni belgilaydi), `ru.ts`
   (`satisfies` bilan bir xil kalitlar), `cyrillic.ts` (`toCyrillic` —
   backend `packages/core/core/text` dagi qoidalar bo'yicha, testi bilan),
   `index.ts` (`t`, `useT`, til konteksti).
5. `src/api/`: `client.ts` (base URL, Bearer, 401 → bitta refresh → qayta urinish,
   `ApiError`), `token-store.ts`, `errors.ts` (`errorMessage`), `types.ts`
   (`api-docs.json` dan barcha `Web*` sxemalar), `endpoints.ts`, `query-keys.ts`.
   Qoidalar: `.claude/rules/api.md`, `.claude/rules/security.md`.
6. `src/routes.tsx`: `docs/screens.md` dagi route'lar, hozircha `TodoPage`
   (qaysi artboard va endpointlar kerakligi yozilgan holda). `AuthGuard`,
   `AppShell` (telefon: pastki navigatsiya; kompyuter: yon/yuqori).
7. `npm run typecheck && npm run lint && npm test && npm run build` — toza bo'lsin.
8. `CLAUDE.md` dagi "Holat" bo'limini yangila.

Kod yozishdan oldin rejani 5–8 qatorda ko'rsat.
