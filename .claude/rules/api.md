# API bilan ishlash

Backend: `/api/v1` (FastAPI). Kontrakt — `api-docs.json`. Dev'da Vite `/api`
ni backendga proxy qiladi; prod'da `VITE_API_BASE` (bo'sh = shu origin).

## Qatlamlar

```
komponent → features/*/use-*.ts (TanStack Query) → api/endpoints.ts → api/client.ts → fetch
```

- Komponentda `fetch`, xom URL yoki `Authorization` yozilmaydi.
- URL satri faqat `endpoints.ts` da. Har bir query kaliti `query-keys.ts` da —
  joyida `['decks', id]` yozish taqiqlanadi.
- Tiplar `types.ts` da, nomlari backend sxemasi bilan bir xil (`WebGeneration`,
  `WebMe`, `DeckTextView`). Sxemadan tip olish: `api-binding` skili.

## Ochiq va himoyalangan yo'llar

Tokensiz: `auth/*`, `GET /purposes`, `GET /templates`, `GET /feedback/reasons`,
`GET /pricing`, `GET /topups/options`, `/templates/{key}.jpg` (rasm, sxemada yo'q).
Qolgani `Authorization: Bearer <access_token>` (`api-docs.json` da `security`).

## Kirish oqimi (`auth`)

1. `POST /auth/login` → `{login_id, bot_url, expires_at}`. `bot_url` ni tugma va
   QR sifatida ko'rsat (telefonda — to'g'ridan-to'g'ri ochish).
2. `GET /auth/login/{login_id}` ni **2 s** da bir so'ra: `state` =
   `waiting | done | declined | expired`. `done` da `tokens` **bir marta** keladi.
   `expires_at` o'tsa yoki `expired` — so'rovni to'xtat, "Qaytadan" taklif qil.
   Login boshlash IP bo'yicha 10/daq cheklangan (429).
3. `POST /auth/refresh {refresh_token}` → yangi `WebTokens`. `expires_in` (s)
   tugashidan ~60 s oldin yoki 401 da — faqat `client.ts` ichida, bitta
   refresh bir vaqtda (parallel 401 lar bitta promise'ni kutadi).
4. `POST /auth/logout {refresh_token}` → 204, so'ng tokenlar tozalanadi.

## Kuzatiladigan (poll) narsalar

| Nima | Endpoint | Interval | To'xtash |
|---|---|---|---|
| Kirish | `GET /auth/login/{id}` | 2 s | `state != waiting` |
| Taqdimot | `GET /decks/{id}` | 2 s | `status` ∈ `outline_ready, done, failed, cancelled` |
| To'lov | `GET /topups/{id}` | 3 s (sahifa ochiq bo'lsa) | `status` ∈ `paid, cancelled, refunded` |

`refetchInterval` funksiya bilan: `(q) => isFinal(q.state.data) ? false : 2000`.
Tab yashirin bo'lsa poll to'xtaydi (TanStack default) — buni o'chirma.
Restyle / PDF / matn tahriri `WebQueued.deck_id` qaytaradi — o'sha id
`GET /decks/{deck_id}` orqali xuddi shunday kuzatiladi.

## Xatolar

Backend rad etsa `detail` — **kalit**, sayt uni so'zlaydi (`t('refusal.<kalit>')`):

| `detail` | HTTP | Ma'nosi |
|---|---|---|
| `no_funds` | 402 | Balans yetmaydi → to'ldirish oynasi (N_Balans) |
| `busy` | 409 | Oldingi taqdimot hali tayyorlanmoqda (W_Obuna) |
| `wrong_state` | 409 | Bu holatda bu amal yo'q — `GET /decks/{id}` ni qayta o'qi |
| `not_subscribed` | 403 | Kanalga obuna kerak — `WebMe.required_channels` |
| `needs_document` | 422 | Himoya/hisobot uchun fayl (`source_id`) shart |
| `bad_request` | 422 | Buyurtma noto'g'ri |
| `not_found` | 404 | Sahifa darajasida "Topilmadi" |
| `queue_down` | 503 | Navbat ishlamayapti — keyinroq |
| `topup_unavailable` | 422 | So'mda to'ldirish o'chiq |
| `gateway_error` | 502 | To'lov tizimi javob bermadi |
| `unreadable_document` | 415 | Fayl o'qilmadi (N_FaylXato) |
| `unreadable_picture` | 415 | Rasm o'qilmadi |
| `no_picture_store` | 503 | Rasm yuklash o'chiq |

- `422` FastAPI validatsiyasi (`HTTPValidationError`, `detail` — massiv) va
  matn tahririning rad javobi (`detail: {path}`) — boshqa shakl. `errors.ts`
  `ApiError` uchala shaklni ajratadi: `refusal` (kalit), `fieldErrors`, `path`.
- `429` — "Juda tez, biroz kuting". `401` — faqat `client.ts` (refresh → qayta
  urinish → bo'lmasa `/kirish`).
- Xom `error.message` UI'ga chiqmaydi: `errorMessage(err, t)`.
- Noma'lum kalit → umumiy "Nimadir xato ketdi" + konsolga emas, Sentry'ga (keyin).

## Fayllar

- Yuklab olish (`GET /library/{id}/file`) Bearer talab qiladi → `<a href>` ishlamaydi.
  `lib/download.ts`: `fetch` → `blob` → `Content-Disposition` dagi nom → saqlash.
- Yuklash (`POST /sources?filename=`, `POST /library/{id}/pictures/upload?path=`)
  — body **xom bayt**, `Content-Type: application/octet-stream`, `FormData` emas.
  `filename` URL-encode qilinadi.

## Mutatsiyalar va kesh

| Amal | Keyin |
|---|---|
| `POST /decks` | javobni `decks.detail(id)` ga yoz, `/taqdimot/:id` ga o't |
| `approve`, `retry`, `cancel` | javobni `decks.detail(id)` ga yoz; `me` (balans) invalidatsiya |
| `restyle`, `pdf`, `PUT text` | `library.all()` invalidatsiya, yangi `deck_id` ni kuzat |
| `DELETE /library/{id}` | `library.all()` |
| `PUT /me/profile`, `/me/language` | javob — to'liq `WebMe` → `setQueryData(me)` |
| `PUT feedback` | `library.feedback(id)` ga yoz |
| to'lov `paid` bo'lganda | `me`, `me.transactions` invalidatsiya |

Pul bilan bog'liq amalda optimistic update yo'q — javobni kut.

## `api-docs.json` yangilanganda

`/sync-api` — farqlarni ko'rsatadi, `types.ts`/`endpoints.ts`/hooklarni moslaydi.
