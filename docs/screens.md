# Ekranlar xaritasi

Manba: Design kanvas **"Taqdimchi — veb-ilova dizayni"** —
https://claude.ai/artifact/TFG57YW5wPibCW5wVdNab4. Artboard fayli
`project/<Nom>.dc.html`; o'qish — `design-screen` skili.

Prefikslar: kompyuter (1440, prefikssiz), `M_`/`N_` — telefon (390×844),
`W_` — 19-noyabr sayt API'si uchun qo'shilgan telefon ekranlari. Telefon
"sheet"lari kompyuterda modal. Route'lar — **taklif**, birinchi ekranni qurishda
tasdiqlanadi va shu yerda yangilanadi.

| #   | Route                                         | Kompyuter                    | Telefon                  | Holatlar / oynalar                                                                              | Endpointlar                                                    |
| --- | --------------------------------------------- | ---------------------------- | ------------------------ | ----------------------------------------------------------------------------------------------- | -------------------------------------------------------------- |
| 0   | `/kirish`                                     | `Kirish`                     | `M_Kirish`               | `M_Rol` (birinchi kirish, `role` null)                                                          | `auth/login`, `auth/login/{id}`, `me`                          |
| 1   | `/` (yangi taqdimot)                          | `Main`                       | `N_Yaratish`, `N_Himoya` | savollar ustasi (oynalar oʻrniga), `N_FaylXato`, `W_Mavzu`, `W_Obuna`, `N_TitulBosh`, `M_Titul` | `purposes`, `pricing`, `sources`, `topics/check`, `POST decks` |
| 2   | `/taqdimot/:id` — reja                        | `Reja`                       | `N_Reja`                 | jonli `progress.titles`, `N_GenXato`                                                            | `GET decks/{id}` (poll), `cancel`, `retry`                     |
| 3   | `/taqdimot/:id` — dizayn                      | `D_Dizayn` (rejim: yaratish) | `N_Dizayn`               | `N_TitulBosh`, `N_Balans` (`no_funds`)                                                          | `templates`, `approve`                                         |
| 4   | `/taqdimot/:id` — tayyor                      | `Tayyor`                     | `M_Tayyor`               | `W_Fikr` (baho 1–4)                                                                             | `GET decks/{id}`, `library/{id}/file`, `feedback`              |
| 5   | `/taqdimotlar`                                | `Kutubxona`                  | `M_Taqdimotlar`          | bo'sh holat                                                                                     | `GET library?page=`                                            |
| 5a  | `/taqdimotlar/:id` (+ `/dizayn`, `/savollar`) | — (Kutubxona ichida)         | `N_Taqdimot`             | `N_Amallar` (o'chirish), `N_QaytaChizish` / `D_Dizayn` (rejim: qayta chizish), `W_Savollar`     | `restyle`, `pdf`, `questions`, `DELETE`                        |
| 6   | `/taqdimotlar/:id/tahrir`                     | `Tahrir`                     | `N_Tahrir`               | `W_Rasm`                                                                                        | `GET/PUT text`, `pictures`, `pictures/upload`                  |
| 7   | `/profil` (+ `/taklif`)                       | `Profil`                     | `M_Profil`               | `M_Titul`, `W_Til`, `W_Taklif`                                                                  | `me`, `me/profile`, `me/language`, `me/referral`               |
| 8   | `/balans`                                     | `Hisob`                      | `M_Hisob`                | `W_Tarix`, `N_Balans`                                                                           | `topups/options`, `POST topups`, `me/transactions`             |
| 8a  | `/balans/tolov`                               | —                            | `N_Tolov`                | kutilmoqda / to'landi / bekor                                                                   | `GET topups/{id}` (poll)                                       |

`/taqdimot/:id` bitta sahifa: nima ko'rinishini `WebGeneration.status` hal
qiladi (`queued|running` → reja yozilmoqda, `outline_ready` → reja + dizayn,
`rendering|done` → tayyor, `failed` → xato). `D_Dizayn` ning "balans" rejimi —
`no_funds` holati.

## Qurish tartibi

0. ✅ Loyiha skeleti (`/boshlash`): Vite, tokenlar, i18n, `api/` qatlami, layout.
1. ✅ Kirish + sessiya tiklash (`/kirish`, QR kodsiz). ⏳ `M_Rol` — backendda rol endpointi kutilmoqda (Trello #284).
2. ✅ Profil (`/profil`): titul maydonlari (avtomatik saqlash), tungi rejim, chiqish (Trello #285).
   ⏳ Rolni almashtirish — #284; `M_Titul` oynasi — 3-qadamda (`TitleFields` tayyor);
   "Yordam" — sayt API'sida aloqa manzili yoʻq.
3. ✅ Yaratish (`/`): mavzu/fayl, janr, slayd, til, sinf, mavzu tekshiruvi, titul (N_TitulBosh, M_Titul),
   obuna/band, `POST /decks` → `/taqdimot/:id` (Trello #286).
   ✅ Savollar ustasi (Trello #312): Maqsad → Mavzu/Fayl → (Sinf) → Hajm → «Hammasi toʻgʻrimi?»
   (til, matn zichligi, AI rasm, titul), javob pillʼlari, qoralama (`localStorage`), telefonda menyu faqat 1-savolda.
   ⏳ Titulni oʻchirish kaliti — #306 (backend).
   ⏳ "Rejasiz, darhol fayl" (`fast`) — dizayn ekrani bilan, 4-qadamda.
4. ✅ `/taqdimot/:id`: reja (jonli sarlavhalar) → dizayn (galereya, xulosa, jami narx; himoyada boʻsh titul) → tasdiqlash
   (`no_funds` — N_Balans) → tayyorlanmoqda → tayyor (yuklab olish); xato (qayta urinish), bekor;
   yaratishda "rejasiz, darhol fayl" (`fast`) (Trello #287).
   ✅ Yangi maket (Trello #316): progress chizigʻi va «7-slayd yozilmoqda», himoyada «ish oʻqildi» bosqichi;
   tayyorda «Bepul oʻzgartirish» (matn, boshqa dizayn, PDF), komissiya savollari, baho «Yomon / Aʼlo».
   ✅ «Telegramʼga ham yuborildi · Qayta yuborish» (Trello #329, `POST /library/{id}/send`).
5. ✅ `/taqdimotlar` (roʻyxat, sahifalar `?sahifa=`, boʻsh holat), `/taqdimotlar/:id` (yuklab olish, PDF, N_Amallar, oʻchirish),
   `/taqdimotlar/:id/dizayn` (qayta chizish), `/taqdimotlar/:id/savollar` (W_Savollar) (Trello #288).
   ✅ Qidiruv (`?q=`), janr filtri (`?janr=`, himoyalar bitta chipda), «Tayyorlanmoqda» banneri (`in_progress`),
   `/taqdimotlar/:id` — `GET /library/{id}` (Trello #296, backend #295).
   ⏳ Bannerda "7-slayd / 12" — API nechanchi slayd ekanini aytmaydi, oʻrniga qadam matni.
6. ✅ `/taqdimotlar/:id/tahrir`: slaydlar boʻyicha sarlavha va qatorlar, muqovada mavzu va titul varagʻi (profilga ham yoziladi),
   rasm almashtirish (W_Rasm: qidiruv, oʻz rasmi), rad etilgan joy (`detail.path`) belgilanadi, saqlash → yangi taqdimot kuzatiladi (Trello #289).
   ⏳ Qator qoʻshish va diagramma qatori — API tuzilmani oʻzgartirmaydi, diagramma bloki alohida kelmaydi.
7. ✅ `/balans` (balans va bonus alohida, paket / oʻz summasi, toʻlov tizimi, soʻnggi amallar), `/balans/tarix` (W_Tarix:
   Kirim/Sarf, "Yana yuklash"), `/balans/tolov` (N_Tolov: kutilmoqda / toʻlandi / oʻtmadi, taqdimotga qaytish);
   N_Balans oynasida shu yerning oʻzida toʻldirish (Trello #290).
   ⏳ Hisobdagi "yetmaydi" banneri — N_Balans oynasi oʻrnini bosadi; tarixda provayder va taqdimot nomi — API bermaydi.
8. ✅ `/profil/taklif` (W_Taklif, D_W_Taklif: bonus, havola — nusxalash va Telegram ulashish, taklif qilinganlar), ilova tili
   (W_Til oynasi, `PUT /me/language`; kirgach interfeys `WebMe.language` ga oʻtadi), baho (W_Fikr: Tayyor va
   `/taqdimotlar/:id` da 1–5, 1–4 da sabablar va izoh), Profilda «Hisob tarixi» qatori (Trello #291).
   ⏳ «Topilgan bonus» — API bermaydi (`WebReferral` da faqat `bonus` va `invited`).

Har qadam tugagach jadvalga ✅ va haqiqiy route qo'yiladi.
