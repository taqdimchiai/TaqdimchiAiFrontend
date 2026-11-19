---
description: Kanvasdagi artboard(lar) asosida ekranni qurish yoki yangilash
argument-hint: <ekran yoki artboard, masalan "reja" yoki "N_Reja">
---

`design-screen` skilini ishlat va shu ekranni qur: $ARGUMENTS

1. `docs/screens.md` dan tegishli qatorni top (kompyuter, telefon, holatlar,
   endpointlar). Topilmasa — kanvasning `project/canvas.json` idan qidir.
2. Barcha kerakli artboardlarni **bitta** `read` chaqiruvida o'qi.
3. Yetishmayotgan hooklarni `api-binding` skili bilan qo'sh.
4. Sahifani qur, `TodoPage` o'rniga qo'y, matnlarni `uz.ts`/`ru.ts` ga yoz.
5. `npm run typecheck && npm run lint && npm test`.
6. `docs/screens.md` da qatorni ✅ bilan belgila.

Oxirida: dizayndan farq qilgan joylar va API'da yetishmagan narsalar ro'yxati.
