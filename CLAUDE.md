# Taqdimchi — sayt (veb-ilova)

Taqdimchi — talaba va o'qituvchilarga AI bilan `.pptx` taqdimot tayyorlab
beradigan mahsulot. Asosiy kanal — Telegram bot; **bu repo — o'sha botning
brauzerdagi ko'rinishi**: o'sha `users` qatori, o'sha balans, o'sha
taqdimotlar. Kirish bot orqali (`/start web_<id>` → ✅).

Bu repo **faqat frontend**. Backend — `D:/taqdimchi/TaqdimchiAiBackend`
(FastAPI, `apps/backend/app/web/`, prefiks `/api/v1`). Backend kodini o'qish
mumkin, **o'zgartirilmaydi** — API o'zgarishi kerak bo'lsa, foydalanuvchiga
ayt (Trello kartasi 🔵 bilan).

Yonma-yon repolar: `TaqdimchiAiAdmin` (admin panel — shu stekdagi namuna),
`TaqdimchiAiLanding` (statik landing, alohida).

## Haqiqat manbalari

| Nima                    | Qayerda                                                                                                                                                   |
| ----------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| API kontrakti           | `api-docs.json` — backend OpenAPI'dan `/api/v1` qismi. **Qo'lda tahrirlanmaydi**, `npm run sync-api` (yoki `node scripts/sync-api.mjs`) bilan yangilanadi |
| Ekran dizayni           | Design kanvas: https://claude.ai/artifact/TFG57YW5wPibCW5wVdNab4 (51 artboard) — xaritasi `docs/screens.md`, o'qish usuli `design-screen` skilida         |
| Dizayn tizimi           | "Taqdimchi" DS: tokenlar `src/styles/tokens.css` da (kanvasdagi `project/ds/taqdimchi/tokens.json` aksi), brend qoidalari `.claude/rules/ui.md` da        |
| Mahsulot xatti-harakati | Backend `docs/product.md`, `apps/backend/CLAUDE.md` (sayt bo'limi), `core/schemas/web.py` docstringlari                                                   |

## Stek

- **Vite + React 19 + TypeScript** (strict, `noUncheckedIndexedAccess`)
- **TanStack Query v5** — server holati; **React Router v7** (`createBrowserRouter`)
- **Tailwind CSS v4** — ranglar faqat DS tokenlari orqali (`@theme`), dark mode bilan
- Shrift **Onest** (400/500/700), ikonkalar **lucide-react** (stroke, `currentColor`)
- i18n — o'z yengil `t()` qatlamimiz: `uz`, `ru` qo'lda; `uz_cyrl` `uz` dan transliteratsiya
- Test: **Vitest** + Testing Library; formatlash **Prettier**, lint **ESLint**

Stekka yangi kutubxona so'roqsiz qo'shilmaydi (`.claude/rules/workflow.md`).

## Buyruqlar

```bash
npm run dev        # http://localhost:5173, /api → VITE_API_PROXY (default http://localhost:8000)
npm run typecheck  # har o'zgarishdan keyin MAJBURIY
npm run lint
npm test           # vitest run
npm run build
npm run sync-api   # backend ishlab turgan bo'lsa: api-docs.json ni yangilash
```

Backendni lokal ishga tushirish (backend repoda): `uv run uvicorn app.main:app --reload`
(`apps/backend` ichida), Redis kerak. CORS uchun backend `.env` da
`WEB_ORIGINS=["http://localhost:5173"]` — lekin dev'da proxy ishlatiladi, CORS shart emas.

## Papka tuzilmasi (maqsad)

```
src/
  api/        # client.ts, endpoints.ts, types.ts, query-keys.ts, errors.ts, token-store.ts
  i18n/       # uz.ts, ru.ts, cyrillic.ts, index.ts (t, useT)
  components/ # ui/ (tugma, input, sheet, …) + umumiy komponentlar
  features/   # auth/, create/ (mavzu→reja→dizayn→tayyor), library/, edit/, profile/, balance/
  lib/        # format.ts, labels.ts, polling.ts, download.ts
  styles/     # tokens.css, globals.css
  routes.tsx
docs/screens.md  # artboard → route → endpoint xaritasi
```

Feature papkasi: `use-*.ts` (hooklar) + `*-page.tsx` + o'z komponentlari.
Ikki featureda kerak bo'lgan narsa `src/components/` yoki `src/lib/` ga chiqadi.

## Eng muhim qoidalar

1. **`api-docs.json` — yagona kontrakt.** Endpoint, maydon, enum qiymatini xotiradan yozma.
2. **Sayt hech narsani hal qilmaydi.** Narx, holat o'tishlari, to'lov — backendda.
   Frontend backend aytganini ko'rsatadi; rad javobi (`detail` kaliti) tarjima qilinadi.
3. **Barcha pul — butun son, so'm** (`balance`, `cashback`, `charge`, `price`, `amount`).
   Faqat `formatSom()` bilan ko'rsatiladi.
4. **Access token faqat xotirada**; refresh token — `token-store.ts` orqali (`.claude/rules/security.md`).
5. **Har bir ko'rinadigan matn — `t(key)`**, komponentda literal yo'q. O'zbekcha matnda
   `oʻ gʻ` (U+02BB) va `ʼ` (U+02BC); oddiy `'` emas.
6. **Mobil birinchi.** Har ekran 390px da ham, 1440px da ham dizayndagidek ishlaydi.
7. **Ranglar, radius, oraliq — faqat tokenlardan.** Hex yoki `blue-500` yozilmaydi.

Batafsil:

@.claude/rules/api.md
@.claude/rules/domain.md
@.claude/rules/ui.md
@.claude/rules/security.md
@.claude/rules/workflow.md

## Vazifalar

Har vazifa — **Taqdimchi** Trello doskasidagi karta (🟢 `green` = sayt).
Boshlashda va oxirida `trello-tasks` skilini ishlat.

## Holat

0–8-qadamlar tayyor (`docs/screens.md`, Trello #282–#291). Bor narsa:

- Sozlama: Vite, TS strict + `noUncheckedIndexedAccess`, ESLint (oʻ/gʻ apostrof
  qoidasi, `dangerouslySetInnerHTML` taqiqi), Prettier, Vitest (jsdom). `.gitattributes` — LF.
- `src/styles/tokens.css` — DS tokenlari `@theme` da; standart palitra oʻchirilgan.
  `dark:` varianti `data-theme` ni ham, tizimni ham tushunadi (`globals.css`).
- `src/i18n/` — `uz`, `ru`, `uz_cyrl` (backend `to_cyrillic` aksi).
- `src/api/` — barcha endpointlar, tiplar, query kalitlari; `client.ts` refresh bilan, `assetUrl`.
- Umumiy: `components/ui/sheet.tsx` (`<dialog>`: telefonda pastdan, kompyuterda modal),
  `confirm-sheet`, `deck-rating` (baho, W_Fikr), `template-gallery`, `title-fields`, `title-sheet`, `slides-motif`, `logo`;
  `lib/`: `me` (useMe, profil, til, referal), `feedback`, `catalog` (galereya, narx), `labels`, `download`,
  `theme`, `format`, `external-url`.
- Ekranlar: `/kirish` (`features/auth`), `/profil` (+ til oynasi), `/profil/taklif` (`features/profile`),
  `/` yaratish (`features/create`), `/taqdimot/:id` reja → dizayn → tayyor (`features/deck`),
  `/taqdimotlar`, `/taqdimotlar/:id` (+ `/dizayn`, `/savollar`) — kutubxona va bepul amallar (`features/library`),
  `/taqdimotlar/:id/tahrir` — matn tahriri va rasm almashtirish (`features/edit`),
  `/balans`, `/balans/tarix`, `/balans/tolov` — toʻldirish, tarix, toʻlovdan qaytish (`features/balance`;
  toʻldirish formasi `components/topup-form`, buyurtma `lib/topup`).

Deploy — `docs/deploy.md`: CI (`.github/workflows/ci.yml`) → `releases/<…>` + atomik `current`
symlink (`deploy/release.sh`), nginx namunasi `deploy/nginx.conf`; ochiq tab yangi versiyani
`lib/app-version.ts` orqali sezadi.

`M_Rol` — `features/auth/role-gate.tsx` (`role` null boʻlsa, `PUT /me/role`).
Vizual tekshiruvlar soxta API bilan qilingan; haqiqiy backend bilan toʻliq oqim sinalmagan.
Prod backend bilan ishga tushirish:
`VITE_API_PROXY=https://api.taqdimchi.uz VITE_API_BASE= npx vite --port 3000`.

Keyingi qadam — Trello doskasidan (`docs/screens.md` dagi ⏳ bandlar backendni kutadi).
