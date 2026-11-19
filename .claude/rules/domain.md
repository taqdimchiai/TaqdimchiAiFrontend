# Domen: sayt nimani ko'rsatadi

Har band backend `core/schemas/web.py`, `apps/backend/app/web/*.py` va
`apps/backend/CLAUDE.md` dan. Shubha bo'lsa — o'sha fayllarni o'qi (o'qish
ruxsat, o'zgartirish yo'q).

## Foydalanuvchi va hisob

- `WebMe`: `language` (interfeys tili: `uz | uz_cyrl | ru`), `role`
  (`talaba | oqituvchi | null` — null bo'lsa birinchi kirishda M_Rol ekrani),
  `balance` (to'langan pul), `cashback` (bonus — **avval shu sarflanadi**),
  `profile` (titul varag'i: `DeckMeta`), `profile_fields` (rolga qarab, tartibi bilan —
  forma faqat shularni so'raydi va saqlaydi), `required_channels`.
- Titul varag'i (cover) **faqat profildan** chiziladi: buyurtmada titul maydoni yo'q.
  Profil bo'sh bo'lsa — N_TitulBosh oynasi.
- Ikkala hisob UI'da alohida ko'rsatiladi: "Balans" va "Bonus".

## Taqdimot buyurtmasi (`POST /decks`, `WebDeckOrder`)

- `topic` 3..300 belgi; `purpose` (janr, `GET /purposes` dan, `role` bo'yicha
  filtr); `grade` — faqat maktab darsida; `language` — **taqdimot tili** (13 ta,
  interfeys tilidan farqli); `slide_count`; `density` `qisqa|orta|batafsil`;
  `template`; `ai_images`; `fast` (⚡️ — rejasiz darhol fayl); `source_id`.
- Himoya (`himoya_bmi`, `himoya_magistr`, `himoya_kurs`) va amaliyot hisoboti
  (`amaliyot`) `source_id` talab qiladi (aks holda `needs_document`):
  avval `POST /sources` (fayl) → `{source_id, title}`; `title` — mavzu uchun boshlang'ich qiymat.
- Mavzuni oldindan tekshirish: `POST /topics/check` → `TopicVerdict` (rad / qisqartirildi — W_Mavzu).

## Narx (`GET /pricing`)

- `tiers` bo'sh bo'lmasa — oraliq bilan sotiladi, `slide_count` = tanlangan
  tier'ning `min_slides`; aks holda `min..max_slide_count` × `per_slide_price`.
- `ai_images_price` 0 → chizilgan rasmlar sotuvda yo'q, tanlov ko'rsatilmaydi.
- Sayt narxni **taxminan** ko'rsatadi; haqiqiy summa — `WebGeneration.charge`
  (`outline_ready` da). Shu raqam tasdiqlash tugmasida turadi.

## Generatsiya holatlari (`WebGeneration.status`)

```
queued → running → outline_ready ──approve──→ rendering → done
                        │  └─cancel→ cancelled
                        └─(fast: rejasiz)→ rendering
har qayerdan → failed  (retry → shu qator qayta ishlaydi)
```

- `queued`/`running`: `progress.step` (kalit: `step_reading`, `step_analysing`,
  `step_planning`, `step_writing`, `step_reviewing`, `step_drawing`,
  `step_models`, `rendering` …) + `step_args` — `t('step.<kalit>', args)`.
  `progress.titles` — reja kelayotganda slayd sarlavhalari (jonli ro'yxat).
- `outline_ready`: `skeleton` — tasdiqlanadigan reja; `charge` — narx.
  Bu yerda pul hali olinmagan. ✅ `approve` (dizayn ekranidagi `template`,
  `density`, `ai_images` bilan), ❌ `cancel`.
- `failed`: `error_kind` + `progress.outline_kept` — `true` bo'lsa qayta urinish
  **bepul** ekanini ayt.
- `done`: `has_file` → yuklab olish; fayl Telegram chatiga ham ketgan.
- `done`, `cancelled` — yakuniy. `failed` — yakuniy emas.
- Noma'lum `status`/`step` kaliti xom holida chiqmaydi — umumiy matn.

## Kutubxona (`/library`)

- `WebDeck`: `topic, purpose, language, slide_count, template, output_format
  (pptx|pdf), hand_edited, created_at`. Sahifalash `page` (**0 dan** — `library_service.library_page`; oshib ketsa oxirgisiga qisiladi) / `pages` / `total`.
- Variantlar **bepul**: boshqa dizayn (`restyle`), PDF, matn tahriri
  (`GET/PUT text`, `DeckEdit`), rasm almashtirish (`pictures`, `pictures/upload`).
  Har biri yangi taqdimot — `WebQueued.deck_id`. `queued: false` — "o'zgarish yo'q".
- `questions` — himoya uchun komissiya savollari (W_Savollar).
- `feedback` — baho 1..5; 1–4 da sabablar (`GET /feedback/reasons`) va izoh (W_Fikr).
- `DELETE` — saytdan yashirish (tasdiqlash bilan).

## To'ldirish (so'mda, WLCM: Payme/Click/Uzum)

- `GET /topups/options`: `enabled` false → bo'lim o'chiq; `packages`, `min/max_amount`
  (`max_amount` 0 → faqat paketlar), `providers`.
- `POST /topups {amount, provider}` → `order_id` ni `sessionStorage` ga yoz,
  so'ng `checkout_url` ga o't (`location.assign`). Qaytish manzili backendda
  bitta, o'zgarmas (`WLCM_WEB_RETURN_URL`, buyurtma id'si **qo'shilmaydi**) —
  shu manzil saytning `/balans/tolov` sahifasi bo'lishi kerak; u saqlangan
  `order_id` bilan `GET /topups/{id}` ni `paid` gacha kuzatadi (N_Tolov). Kredit backend webhook'ida yoziladi — frontend
  balansni o'zi o'zgartirmaydi.
- Hisob tarixi: `GET /me/transactions?page=` (`account`, `kind`, `amount` ±, `balance_after`).

## Referal

`GET /me/referral` → `link`, `bonus`, `invited` (W_Taklif). Havola — botga.
