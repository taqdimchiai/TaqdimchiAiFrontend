# Ekranlar xaritasi

Manba: Design kanvas **"Taqdimchi — veb-ilova dizayni"** —
https://claude.ai/artifact/TFG57YW5wPibCW5wVdNab4. Artboard fayli
`project/<Nom>.dc.html`, roʻyxati `project/canvas.json` (`boards`); oʻqish — `design-screen` skili.
Oxirgi solishtirish: 2026-12-11, 53 artboard — "Toza osmon" ranglari (koʻkimtir neytrallar,
qora oʻrnida siyoh-koʻk) tokenlarga va ekranlarga oʻtkazildi. Yangi ikkitasi — `M_Tayyor_Dars` va
`T_M_Tayyor_Dars` (dars taqdimoti tayyor: «Dars ishlanmasi» kartasi, #359) — `/taqdimot/:id` tayyor holati.

## Kanvas sahifalari

| Sahifa                       | Telefon (390×844)                                                                                          | Kompyuter (1440)                                              |
| ---------------------------- | ---------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------- |
| 1 · Yaratish oqimi           | `N_Yaratish`, `N_Himoya`, `N_Reja`, `N_Dizayn`, `M_Tayyor`                                                 | `Main`, `Reja`, `D_Dizayn`, `Tayyor`                          |
| 2 · Taqdimotlar va tahrir    | `M_Taqdimotlar`, `N_Taqdimot`, `N_Amallar`, `N_Tahrir`, `W_Rasm`, `N_QaytaChizish`, `W_Savollar`, `W_Fikr` | `Kutubxona`, `Tahrir`, `D_W_Rasm`, `D_W_Savollar`, `D_W_Fikr` |
| 3 · Kirish, profil va balans | `M_Kirish`, `M_Rol`, `M_Profil`, `M_Titul`, `W_Til`, `M_Hisob`, `W_Tarix`, `W_Taklif`                      | `Kirish`, `Profil`, `Hisob`, `D_W_Tarix`, `D_W_Taklif`        |
| 4 · Xato va ogohlantirishlar | `W_Mavzu`, `W_Obuna`, `N_FaylXato`, `N_TitulBosh`, `N_Balans`, `N_Tolov`, `N_GenXato`                      | `D_W_Mavzu`, `D_W_Obuna`                                      |
| 5 · Tungi rejim              | `T_N_Yaratish`, `T_N_Reja`, `T_N_Dizayn`, `T_M_Tayyor`, `T_M_Taqdimotlar`, `T_M_Profil`                    | `T_Main`                                                      |

Prefikslar:

- prefikssiz — kompyuter (1440, `expand: fill`); `D_` — kompyuter varianti
  (`D_Dizayn`; `D_W_*` — telefondagi `W_*` oynaning kompyuterdagi koʻrinishi);
- `M_` / `N_` — telefon (390×844); `W_` — 19-noyabr sayt APIʼsi uchun qoʻshilgan telefon ekranlari;
- `T_` — **tungi rejim** nusxasi (oʻsha ekran, `dark` tokenlari bilan). Alohida ekran emas:
  tokenlar (`src/styles/tokens.css`) dark juftini allaqachon beradi, `T_*` — dark tekshiruvining namunasi.

Telefon "sheet"lari kompyuterda modal (`D_W_*` — oʻsha modal maketi). `D_W_*` artboardi yoʻq oynalar
(`W_Til`, `M_Titul`, `N_TitulBosh`, `N_Balans`, `N_FaylXato`, `N_GenXato`) kompyuterda telefon
maketi asosida modal qilib quriladi.

Kanvasdan olib tashlangan (22-noyabr): `N_Maqsad`, `N_Slayd`, `N_Til`, `N_Dars`, `N_Sinf`, `N_Qoshimcha` —
ularning oʻrnini yaratishdagi savollar ustasi (`N_Yaratish`, `Main`) egalladi.

## Route → artboard

| #   | Route                                         | Kompyuter                    | Telefon                  | Tungi                        | Holatlar / oynalar                                                                                           | Endpointlar                                                                |
| --- | --------------------------------------------- | ---------------------------- | ------------------------ | ---------------------------- | ------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------- |
| 0   | `/kirish`                                     | `Kirish`                     | `M_Kirish`               | —                            | `M_Rol` (birinchi kirish, `role` null), sessiya tugadi (`N_GenXato`)                                         | `auth/login`, `auth/login/{id}`, `me`                                      |
| 0a  | `/dizaynlar` (ochiq)                          | — (`Kirish` dagi havola)     | —                        | —                            | galereya `D_Dizayn` dagidek, tanlov saqlanmaydi                                                              | `templates`                                                                |
| 1   | `/` (yangi taqdimot)                          | `Main`                       | `N_Yaratish`, `N_Himoya` | `T_Main`, `T_N_Yaratish`     | savollar ustasi, `N_FaylXato`, `W_Mavzu` / `D_W_Mavzu`, `W_Obuna` / `D_W_Obuna`, `N_TitulBosh`, `M_Titul`    | `purposes`, `pricing`, `sources`, `topics/check`, `POST decks`             |
| 2   | `/taqdimot/:id` — reja                        | `Reja`                       | `N_Reja`                 | `T_N_Reja`                   | jonli `progress.titles`, `N_GenXato`                                                                         | `GET decks/{id}` (poll), `cancel`, `retry`                                 |
| 3   | `/taqdimot/:id` — dizayn                      | `D_Dizayn` (rejim: yaratish) | `N_Dizayn`               | `T_N_Dizayn`                 | `N_TitulBosh`, `N_Balans` (`no_funds`)                                                                       | `templates`, `approve`                                                     |
| 4   | `/taqdimot/:id` — tayyor                      | `Tayyor`                     | `M_Tayyor`               | `T_M_Tayyor`                 | `W_Fikr` / `D_W_Fikr` (baho 1–4)                                                                             | `GET decks/{id}`, `library/{id}/file`, `send`, `feedback`                  |
| 5   | `/taqdimotlar`                                | `Kutubxona`                  | `M_Taqdimotlar`          | `T_M_Taqdimotlar`            | boʻsh holat, «Tayyorlanmoqda» banneri                                                                        | `GET library?page=`                                                        |
| 5a  | `/taqdimotlar/:id` (+ `/dizayn`, `/savollar`) | — (Kutubxona ichida)         | `N_Taqdimot`             | —                            | `N_Amallar` (oʻchirish), `N_QaytaChizish` / `D_Dizayn` (rejim: qayta chizish), `W_Savollar` / `D_W_Savollar` | `GET library/{id}`, `restyle`, `pdf`, `questions`, `lesson-plan`, `DELETE` |
| 6   | `/taqdimotlar/:id/tahrir`                     | `Tahrir`                     | `N_Tahrir`               | —                            | `W_Rasm` / `D_W_Rasm`                                                                                        | `GET/PUT text`, `pictures`, `pictures/upload`                              |
| 7   | `/profil` (+ `/taklif`)                       | `Profil`                     | `M_Profil`               | `T_M_Profil` (rejim tanlovi) | `M_Titul`, `W_Til`, `W_Taklif` / `D_W_Taklif`                                                                | `me`, `me/profile`, `me/language`, `me/referral`                           |
| 8   | `/balans` (+ `/tarix`)                        | `Hisob`                      | `M_Hisob`                | —                            | `W_Tarix` / `D_W_Tarix`, `N_Balans`                                                                          | `topups/options`, `POST topups`, `me/transactions`                         |
| 8a  | `/balans/tolov`                               | —                            | `N_Tolov`                | —                            | kutilmoqda / toʻlandi / bekor                                                                                | `GET topups/{id}` (poll)                                                   |

`/taqdimot/:id` bitta sahifa: nima koʻrinishini `WebGeneration.status` hal
qiladi (`queued|running` → reja yozilmoqda, `outline_ready` → reja + dizayn,
`rendering|done` → tayyor, `failed` → xato). `D_Dizayn` ning "balans" rejimi —
`no_funds` holati.

## Qurish tartibi

⏳ — backend yoki qaror kutilmoqda; qavsda kutilayotgan Trello kartasi.

0. ✅ Loyiha skeleti (`/boshlash`): Vite, tokenlar, i18n, `api/` qatlami, layout.
1. ✅ Kirish + sessiya tiklash (`/kirish`), sessiya tugashi oynasi (Trello #283, #325).
   ✅ `M_Rol` — `role` null boʻlsa kirgandan keyin «Siz kimsiz?», `PUT /me/role` (`RoleGate`, Trello #292).
   ✅ «Kirish tugamadi» (M_Kirish «qaytmadi»): bot ochilgan kirish tabning `sessionStorage` ida saqlanadi — telefonda
   sahifa qayta yuklansa oʻsha kirish davom etadi, tasdiqlanmagan boʻlsa «Botda tasdiqlash» / «Qaytadan boshlash» (Trello #318).
   ✅ «Yordamga yozish» («Kirish tugamadi» holatida) — ochiq `GET /support`, manzil yoʻq boʻlsa yashirin (Trello #335). ⏳ Shartlar havolalari — #319. Bot qadamlari matni botdagi tugmaga mos («Ha, kiraman»), maketdagi «Tasdiqlash» emas.
   ✖ Telegram ichida «Kirilmoqda…» (`initData`) — qilinmaydi: sayt mini-app emas (Trello #309).
   ✅ Kompyuterda QR kod (`bot_url` dan, brauzerda; `qrcode` faqat `md`+ da yuklanadi) va ochiq
   dizaynlar galereyasi `/dizaynlar` (tokensiz `GET /templates` — «erkin» janri) (Trello #326).
2. ✅ Profil (`/profil`): titul maydonlari (avtomatik saqlash), tungi rejim, chiqish (Trello #285).
   ✅ «Men» — rolni almashtirish, titul maydonlari yangi rolnikiga oʻtadi (Trello #292). ✅ «Yordam» qatori — `GET /support` (Trello #335).
3. ✅ Yaratish (`/`): mavzu/fayl, janr, slayd, til, sinf, mavzu tekshiruvi, titul (N_TitulBosh, M_Titul),
   obuna/band, `POST /decks` → `/taqdimot/:id` (Trello #286).
   ✅ Savollar ustasi (Trello #312): Maqsad → Mavzu/Fayl → (Sinf) → Hajm → «Hammasi toʻgʻrimi?»
   (til, matn zichligi, AI rasm, titul), javob pillʼlari, qoralama (`localStorage`), telefonda menyu faqat 1-savolda.
   ✅ 4 bosqichli koʻrsatkich: Savollar · Reja · Dizayn · Tayyor (Trello #313). ✅ Fayl xatosi yordami (Trello #325).
   ⏳ Titulni oʻchirish kaliti — 🔵 #306.
   ✅ `busy` oynasida tayyorlanayotgan taqdimot va jarayoni — `GET /decks/active` (Trello #335).
   ⏳ Galereyada janrga tavsiya etilgan dizaynlar — 🔵 #307.
4. ✅ `/taqdimot/:id`: reja (jonli sarlavhalar) → dizayn (galereya, xulosa, jami narx; himoyada boʻsh titul) → tasdiqlash
   (`no_funds` — N_Balans) → tayyorlanmoqda → tayyor (yuklab olish); xato (qayta urinish), bekor;
   yaratishda "rejasiz, darhol fayl" (`fast`) (Trello #287). ✅ Dizayn ekrani yangi maketda (Trello #315).
   ✅ Yangi maket (Trello #316): progress chizigʻi va «7-slayd yozilmoqda», himoyada «ish oʻqildi» bosqichi;
   tayyorda «Bepul oʻzgartirish» (matn, boshqa dizayn, PDF), komissiya savollari, baho «Yomon / Aʼlo».
   ✅ «Telegramʼga ham yuborildi · Qayta yuborish» (Trello #329, `POST /library/{id}/send`).
   ✅ Toʻlovdan qaytgach tanlangan dizayn bilan davom etish (Trello #320).
   ✅ Rejani tahrirlash (Trello #314): sarlavha, yuqoriga koʻchirish, oʻchirish («… oʻchirildi · Bekor qilish», 5 s),
   «Slayd qoʻshish»; muqova va «rahmat» (`fixed_slides`) joyida. «Dizayn tanlash» — `PUT /decks/{id}/plan` (oʻzgargan boʻlsa),
   dizayn ekrani qayta hisoblangan `charge` ni koʻradi.
5. ✅ `/taqdimotlar` (roʻyxat, sahifalar `?sahifa=`, boʻsh holat), `/taqdimotlar/:id` (yuklab olish, PDF, N_Amallar, oʻchirish),
   `/taqdimotlar/:id/dizayn` (qayta chizish), `/taqdimotlar/:id/savollar` (W_Savollar) (Trello #288).
   ✅ Qidiruv (`?q=`), janr filtri (`?janr=`, himoyalar bitta chipda), «Tayyorlanmoqda» banneri (`in_progress`,
   «7-slayd / 12» — `progress.slide`/`slides`, Trello #311), `/taqdimotlar/:id` — `GET /library/{id}` (Trello #296, backend #295).
   ✅ PDF faylni yuklab olish (Trello #328).
6. ✅ `/taqdimotlar/:id/tahrir`: slaydlar boʻyicha sarlavha va qatorlar, muqovada mavzu va titul varagʻi (profilga ham yoziladi),
   rasm almashtirish (W_Rasm / D_W_Rasm: qidiruv, oʻz rasmi), rad etilgan joy (`detail.path`) belgilanadi,
   saqlash → yangi taqdimot kuzatiladi (Trello #289). ✅ Qoralama va chiqishda soʻrash (Trello #317, #324).
   ⏳ Qator qoʻshish va diagramma qatorlari — backend 🔵 #299 da qilingan (`lists`, `charts`), lekin
   `api-docs.json` da hali yoʻq: `npm run sync-api`, soʻng sayt tomoni.
   ⏳ Sigʻmaydigan matn haqida ogohlantirish — 🔵 #310.
7. ✅ `/balans` (balans va bonus alohida, paket / oʻz summasi, toʻlov tizimi, soʻnggi amallar), `/balans/tarix` (W_Tarix /
   D_W_Tarix: Kirim/Sarf, "Yana yuklash"), `/balans/tolov` (N_Tolov: kutilmoqda / toʻlandi / oʻtmadi, taqdimotga qaytish);
   N_Balans oynasida shu yerning oʻzida toʻldirish (Trello #290, #324).
   ⏳ Hisobdagi "yetmaydi" banneri — N_Balans oynasi oʻrnini bosadi.
   ✅ Tarixda toʻlov tizimi va taqdimot nomi — `WebTransaction.topic/slide_count/provider` (Trello #335).
8. ✅ `/profil/taklif` (W_Taklif, D_W_Taklif: bonus, havola — nusxalash va Telegram ulashish, taklif qilinganlar), ilova tili
   (W_Til oynasi, `PUT /me/language`; kirgach interfeys `WebMe.language` ga oʻtadi), baho (W_Fikr / D_W_Fikr: Tayyor va
   `/taqdimotlar/:id` da 1–5, 1–4 da sabablar va izoh), Profilda «Hisob tarixi» qatori (Trello #291).
   ✅ «Topilgan bonus» — `WebReferral.earned` (Trello #335).
9. Tungi rejim: alohida qurish yoʻq — har ekran `T_*` artboardi bilan dark mavzuda solishtiriladi
   (`T_*` yoʻq ekranlar — tokenlarning dark jufti boʻyicha). Ochiq tekshiruv — #293.

Har qadam tugagach jadvalga ✅ va haqiqiy route qoʻyiladi. Kanvasga artboard qoʻshilsa yoki olib tashlansa —
«Kanvas sahifalari» jadvali `project/canvas.json` boʻyicha yangilanadi.
