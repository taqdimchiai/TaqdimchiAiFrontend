---
description: Backend OpenAPI'dan api-docs.json ni yangilab, frontend tiplari va endpointlarini moslashtirish
argument-hint: "[openapi manzili yoki fayli; bo'sh — http://localhost:8000/openapi.json]"
allowed-tools: Read, Grep, Glob, Edit, Bash(node scripts/sync-api.mjs:*), Bash(git diff:*), Bash(npm run typecheck:*), Bash(npm run lint:*), Bash(npm test:*)
---

1. `node scripts/sync-api.mjs $ARGUMENTS` — `api-docs.json` yangilanadi.
   Backend ishlamayotgan bo'lsa, foydalanuvchiga ayt: backend repoda
   `apps/backend` ichida `uv run uvicorn app.main:app` (yoki
   `uv run python -c "from app.main import app; import json; print(json.dumps(app.openapi()))" > openapi.json`
   va shu faylni argument qilib ber).
2. `git diff --stat api-docs.json` va `git diff api-docs.json` — nima o'zgardi:
   yangi/o'chgan yo'llar, sxema maydonlari, `required`, enumlar.
3. Avval farqlar ro'yxatini ko'rsat, keyin `src/api/types.ts`,
   `endpoints.ts`, `query-keys.ts`, hooklar va foydalanuvchi joylarini mosla.
   Yangi rad kalitlari bo'lsa — `.claude/rules/api.md` jadvali va `i18n`.
4. `npm run typecheck && npm run lint && npm test`.
5. Hisobot: qo'shilgan / o'zgargan / o'chgan endpointlar va ta'sirlangan fayllar.

`api-docs.json` ni qo'lda tahrirlama.
