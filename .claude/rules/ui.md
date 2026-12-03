# UI, dizayn tizimi va matn

## Dizayn manbai

Har ekran kanvasdagi artboarddan quriladi (`design-screen` skili,
xarita `docs/screens.md`). Kanvasdagi artboard — **maket**: tuzilma, matn,
holatlar va o'lchamlar undan olinadi; kod esa React + tokenlar bilan yoziladi
(`.dc.html` dagi inline stillar ko'chirilmaydi).

Har ekranning **ikki** artboardi bor: kompyuter (1440, `expand: fill`) va
telefon (390×844). Bitta komponent ikkalasini qoplaydi — breakpoint `md` (768px).
Telefon sheet'lari (`… (sheet)`) — kompyuterda modal dialog.

## Tokenlar (Taqdimchi DS)

`src/styles/tokens.css` da CSS o'zgaruvchilar, Tailwind `@theme` orqali sinflar:

| Token                | Light             | Dark              | Qachon                                              |
| -------------------- | ----------------- | ----------------- | --------------------------------------------------- |
| `surface`            | #F5F3EE           | #0E0E13           | sahifa foni                                         |
| `surface-raised`     | #FFFFFF           | #22222D           | karta, modal, input                                 |
| `surface-sunken`     | #E9E6DF           | #08080B           | ikkinchi darajali blok                              |
| `line`               | #DDD9CF           | #3A3A48           | chegara, ajratgich                                  |
| `line-strong`        | #8A857B           | #7A798A           | input, select, tanlanmagan variant chegarasi (≥3:1) |
| `ink` / `ink-muted`  | #14141B / #5C5A55 | #F5F3EE / #A9A8B3 | matn                                                |
| `brand`              | #2447F5           | #6F86FF           | primary tugma, faol holat                           |
| `brand-strong`       | #1733C4           | #AFC0FF           | brend rangidagi **matn**, havola                    |
| `brand-soft`         | #DDE3FE           | #263070           | badge, tanlangan qator                              |
| `on-brand`           | #FFFFFF           | #0B0F2A           | brand fonidagi matn                                 |
| `spark`              | #FFB224           | #FFB224           | AI uchqun — faqat kichik belgi, matn emas           |
| `success` / `danger` | #1E7B4F / #C4331B | #5CD69A / #FF8A73 | faqat holat                                         |

- Mavzu: standart — **kunduzgi**; tungi va "tizim" — Profildan (`lib/theme.ts`).
- Radius: `sm` 8, `md` 14 (tugma, input), `lg` 28 (karta), `pill` 999 (badge, CTA).
- Oraliq 4px shkalasi; mobil gutter 16px.
- Soya (`shadow-card`) faqat suzuvchi elementlarga (modal, dropdown, sheet).
  Oddiy kartalar soyasiz — `surface-raised` yoki `line` chegara.
- Tipografiya: `display` 56/60, `h1` 40/48, `h2` 28/36, `h3` 20/28 (700,
  manfiy harf oralig'i), `body` 16/24, `body-strong` 16/24·500, `caption` 13/18·500.
- Fokus halqasi: 2px bo'shliq + 2px `brand`. Hech qachon `outline: none` o'zi yolg'iz.

## Brend

- Bir ekranda **bitta** primary tugma.
- Logotip matnda "Taqdimchi", logotipda kichik harf `taqdimchi`. Fayllar: `D:/taqdimchi/design/logo`.
- Maskot (`D:/taqdimchi/design/mascot`) — bo'sh holat va yuklanish ekranlarida;
  cho'zilmaydi, rangi o'zgarmaydi, ≥160px balandlik.
- Takroriy motiv: ustma-ust slaydlar (22% / 50% / 100%) — skeleton/loader uchun.
- Ikonkalar: lucide-react, stroke 1.75–2. **Emoji UI belgisi emas.**
- Gradient fon, chap chegarali kartalar, isbotsiz "№1" da'volar — yo'q.

## Matn va til

- Interfeys tillari: `uz` (lotin, asosiy), `uz_cyrl`, `ru`. Til `WebMe.language`
  dan; kirishdan oldin — brauzer/`localStorage`. O'zgartirish `PUT /me/language` (W_Til).
- Har ko'rinadigan satr `src/i18n/uz.ts` va `ru.ts` da kalit; `uz_cyrl`
  `uz` dan `toCyrillic()` bilan **avtomatik** (qo'lda yozilmaydi).
- O'zbekcha: `oʻ`, `gʻ` — U+02BB; tutuq belgisi `ʼ` — U+02BC. `o'`, `‘`, `’` emas.
  Kanvas maketlarida oddiy `'` turgan bo'lishi mumkin — ko'chirganda almashtir.
- Ovoz: "siz", qisqa gap, fe'l bilan boshlanadi ("Mavzuni yozing", "Yuklab oling").
  Undovlarni ko'paytirma.
- Backend kalitlari (`purpose`, `status`, `step`, `refusal`, `template`
  kategoriyasi) `lib/labels.ts` orqali `t()` ga; noma'lum kalit — umumiy matn.
- Sana: `Intl.DateTimeFormat` tanlangan tilda; pul: `formatSom(12000)` → "12 000 soʻm".

## Holatlar

Har so'rovli blok to'rt holatda: yuklanmoqda (skeleton, spinner emas) → xato
(qayta urinish bilan) → bo'sh (aniq matn + maskot) → ma'lumot. Kanvasdagi
"Holat · …" artboardlari shu holatlarning dizayni.

## Kirish imkoniyati

- Haqiqiy `<button>`, `<a href>`, `<label>` + `<input>`; `div onClick` yo'q.
- Ikonka-tugmada `aria-label`. Teginish maydoni ≥ 44px.
- Kontrast ≥ 4.5:1 ikkala mavzuda.
- Sheet/modal: fokus ichida qoladi, `Esc` yopadi, yopilganda fokus qaytadi.

## Taqiqlar

- Server ma'lumotini `useState` + `useEffect` bilan olish.
- Inline `style={{}}` (dinamik o'lchamdan tashqari), hex rang, Tailwind palitra ranglari.
- `any`; `console.log` ni qoldirish; `dangerouslySetInnerHTML`.
