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
| `surface`            | #F3F6FD           | #0B1030           | sahifa foni                                         |
| `surface-raised`     | #FFFFFF           | #151C45           | karta, modal, input                                 |
| `surface-sunken`     | #E6ECFA           | #070B24           | ikkinchi darajali blok                              |
| `line`               | #D3DCF2           | #2B3566           | chegara, ajratgich                                  |
| `line-strong`        | #7A86B3           | #7A86B3           | input, select, tanlanmagan variant chegarasi (≥3:1) |
| `ink` / `ink-muted`  | #101A45 / #4B5683 | #F1F4FF / #A9B3DA | matn                                                |
| `brand`              | #2447F5           | #7D93FF           | primary tugma, faol holat, avatar                   |
| `brand-strong`       | #1733C4           | #AFC0FF           | brend rangidagi **matn**, havola                    |
| `brand-soft`         | #DDE3FE           | #263070           | badge, tanlangan chip/sahifa, narx paneli, kirish   |
| `on-brand`           | #FFFFFF           | #0B1030           | brand fonidagi matn                                 |
| `spark`              | #FFB224           | #FFB224           | AI uchqun — faqat kichik belgi, matn emas           |
| `success` / `danger` | #1E7B4F / #C4331B | #5CD69A / #FF8A73 | faqat holat                                         |

- Ranglar — "Toza osmon" yoʻnalishi (2026-12): neytrallar koʻkimtir, qora yoʻq. Ikkinchi
  faol rang `ink` emas: avatar — `brand`, tanlangan chip va sahifa raqami — `brand-soft` fon,
  `brand-strong` matn, `brand` chegara (darkʼda matn `ink`). `bg-ink` — faqat toast.
- `success` matni `surface-sunken` ustida 4.43:1 — badge'ni `surface-raised` yoki `surface` ustiga qoʻy.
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
