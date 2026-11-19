# Ish tartibi

## Boshlashdan oldin

1. Trello kartasini top yoki yarat (`trello-tasks`).
2. Ekran bo'lsa — `docs/screens.md` dan artboard(lar)ni top va `design-screen`
   skili bilan o'qi (kompyuter + telefon + tegishli "Holat" artboardlari).
3. Endpoint kerak bo'lsa — `api-docs.json` dan tekshir. Xatti-harakat noaniq
   bo'lsa — backenddagi endpoint faylini va `core/schemas/web.py` ni o'qi.
4. O'xshash narsa allaqachon bormi — avval borini ishlat.

## O'zgarishdan keyin — majburiy

```bash
npm run typecheck && npm run lint && npm test
```

Uchalasi toza bo'lmasa ish tugamagan. Xatoni `any`, `@ts-ignore`,
`eslint-disable` bilan yashirma.

## Vizual tekshiruv

UI o'zgarsa: `npm run dev`, brauzerda **390px va 1440px** da, light va dark
mavzuda ochib ko'r va artboard bilan solishtir. Backend ishlamasa — buni ayt,
"tayyor" dema.

## Backend bilan chegara

- Backend kodini o'qish — ha; o'zgartirish — yo'q.
- API'da yetishmayotgan narsa bo'lsa: frontendda "aylanib o'tish" o'ylab topma.
  Foydalanuvchiga ayt va Trello'da 🔵 karta taklif qil.
- `api-docs.json` faqat `npm run sync-api` bilan yangilanadi.

## Git

- Commit xabari inglizcha, conventional (`feat(create): …`, `fix(auth): …`),
  Trello kartasi bo'lsa oxirida `#<raqam>`.
- Commit va push — faqat foydalanuvchi so'raganda.

## Nima qilinmaydi

- So'ralmagan sahifa yoki funksiya qo'shish.
- `package.json` ga so'roqsiz kutubxona qo'shish — avval nima uchun kerakligini ayt.
- Bir vazifada bir nechta featureni aralashtirish.

## Kod uslubi

- Prettier: nuqtali vergulsiz, bitta qo'shtirnoq, 100 belgi.
- Fayl nomlari kebab-case (`plan-page.tsx`, `use-deck.ts`); komponentlar PascalCase.
- Import tartibi: tashqi → `@/api` → `@/components` → `@/features` → `@/lib` → nisbiy.
- Kod va identifikatorlar inglizcha; izohlar — **nima uchun**, qisqa.
