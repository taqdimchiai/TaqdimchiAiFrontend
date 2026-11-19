# Xavfsizlik

Sayt foydalanuvchining puliga (balans, to'lov) va Telegram akkauntiga bog'liq.

## Tokenlar

- **Access token faqat xotirada** (`src/api/token-store.ts`). `localStorage`,
  `sessionStorage`, cookie, IndexedDB ga yozilmaydi.
- **Refresh token** backenddan body'da keladi (cookie emas), shuning uchun
  sahifa yangilanganda sessiya tiklanishi uchun u `localStorage` da turadi —
  faqat `token-store.ts` orqali, bitta kalit ostida. Boshqa joy uni o'qimaydi.
- Ilova ochilganda: refresh token bor → `POST /auth/refresh` → access xotiraga.
  Muvaffaqiyatsiz → tozalash va `/kirish`.
- Chiqish: `POST /auth/logout` + tozalash; boshqa tablar `storage` eventi orqali chiqadi.
- Tokenlar URL'ga, logga, Sentry'ga, xato matniga tushmaydi.

## XSS

- `dangerouslySetInnerHTML` ishlatilmaydi. Foydalanuvchi matni (mavzu, reja,
  slayd matni) — har doim oddiy matn sifatida.
- Tashqi havola (`checkout_url`, `bot_url`, referal) faqat `https:` yoki `tg:`
  sxemasi tekshirilgandan keyin ochiladi.
- Yangi tashqi skript/CDN qo'shilmaydi (shrift — Google Fonts `Onest`).

## Muhit

- `VITE_` bilan boshlanadigan har narsa brauzerga tushadi — u yerda sir yo'q.
  Sayt uchun sir umuman kerak emas.
- `.env` o'qilmaydi va commit qilinmaydi; namunasi `.env.example`.

## Yozuv amallari

- O'chirish (`DELETE /library/{id}`), bekor qilish (`cancel`) — tasdiqlash bilan.
- To'lov tugmasi bosilgach `disabled` — ikki marta buyurtma ketmasin.
- Tasdiqlash tugmasida summa (`charge`) ko'rinib turadi.
