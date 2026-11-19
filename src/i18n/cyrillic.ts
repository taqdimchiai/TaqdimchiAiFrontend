/**
 * Oʻzbekcha lotin → kirill. Backend `packages/core/core/text/cyrillic.py`
 * (`to_cyrillic`) ning aynan aksi: interfeysning `uz_cyrl` varianti qoʻlda
 * yozilmaydi, `uz` lugʻatidan shu funksiya bilan olinadi.
 *
 * Belgilash saqlanadi: HTML teglar, `{placeholder}` lar va `<code>` ichi.
 * Qoida oʻzgarsa — avval backendda, keyin shu yerda (testlar ikkalasida bir xil).
 */

// Uzunrogʻi birinchi: `oʻ` `o` dan, `sh` `s` dan oldin. `oʻ` — U+02BB, `ʼ` — U+02BC.
const MAP: Record<string, string> = {
  // `y` + `oʻ` — undosh, `yo` emas: `yoʻl` → `йўл`.
  yoʻ: 'йў',
  Yoʻ: 'Йў',
  YOʻ: 'ЙЎ',
  oʻ: 'ў',
  Oʻ: 'Ў',
  gʻ: 'ғ',
  Gʻ: 'Ғ',
  sh: 'ш',
  Sh: 'Ш',
  SH: 'Ш',
  ch: 'ч',
  Ch: 'Ч',
  CH: 'Ч',
  yo: 'ё',
  Yo: 'Ё',
  YO: 'Ё',
  yu: 'ю',
  Yu: 'Ю',
  YU: 'Ю',
  ya: 'я',
  Ya: 'Я',
  YA: 'Я',
  ye: 'е',
  Ye: 'Е',
  a: 'а',
  b: 'б',
  d: 'д',
  e: 'е',
  f: 'ф',
  g: 'г',
  h: 'ҳ',
  i: 'и',
  j: 'ж',
  k: 'к',
  l: 'л',
  m: 'м',
  n: 'н',
  o: 'о',
  p: 'п',
  q: 'қ',
  r: 'р',
  s: 'с',
  t: 'т',
  u: 'у',
  v: 'в',
  x: 'х',
  y: 'й',
  z: 'з',
  ʼ: 'ъ',
  A: 'А',
  B: 'Б',
  D: 'Д',
  E: 'Е',
  F: 'Ф',
  G: 'Г',
  H: 'Ҳ',
  I: 'И',
  J: 'Ж',
  K: 'К',
  L: 'Л',
  M: 'М',
  N: 'Н',
  O: 'О',
  P: 'П',
  Q: 'Қ',
  R: 'Р',
  S: 'С',
  T: 'Т',
  U: 'У',
  V: 'В',
  X: 'Х',
  Y: 'Й',
  Z: 'З',
}

// Oʻzbekcha boʻlmagan soʻzlar: brend, fayl kengaytmasi yoki kirillchada
// shakli oʻrnashgan oʻzlashma.
const SPECIAL: Record<string, string> = {
  Telegram: 'Telegram',
  Stars: 'Stars',
  XTR: 'XTR',
  pptx: 'pptx',
  docx: 'docx',
  doc: 'doc',
  pdf: 'pdf',
  PDF: 'PDF',
  Word: 'Word',
  'App Store': 'App Store',
  'Google Play': 'Google Play',
  PremiumBot: 'PremiumBot',
  'fragment.com': 'fragment.com',
  TON: 'TON',
  Payme: 'Payme',
  Click: 'Click',
  Uzum: 'Uzum',
  Paylov: 'Paylov',
  Fakultet: 'Факультет',
  fakultet: 'факультет',
  cashback: 'кэшбэк',
  Cashback: 'Кэшбэк',
}

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
const byLengthDesc = (keys: string[]) => [...keys].sort((a, b) => b.length - a.length)

const LETTERS = new RegExp(byLengthDesc(Object.keys(MAP)).map(escape).join('|'), 'g')
const KEEP = new RegExp(
  '<code>.*?</code>|<[^>]*>|\\{[^{}]*\\}|' +
    byLengthDesc(Object.keys(SPECIAL)).map(escape).join('|'),
  'gs',
)
// Soʻz boshidagi `e` — `э`, boshqa joyda — `е`. Python `\w` unicode — `\p{L}\p{N}_`.
const INITIAL_E = /(?<![\p{L}\p{N}_'ʼʻ])([eE])/gu

function letters(chunk: string): string {
  return chunk
    .replace(INITIAL_E, (_, e: string) => (e === 'E' ? 'Э' : 'э'))
    .replace(LETTERS, (m) => MAP[m] ?? m)
}

/** Oʻzbekcha lotin matnni kirillga oʻgiradi; HTML va `{…}` ga tegmaydi. */
export function toCyrillic(text: string): string {
  let out = ''
  let position = 0
  for (const kept of text.matchAll(KEEP)) {
    const start = kept.index
    out += letters(text.slice(position, start))
    out += SPECIAL[kept[0]] ?? kept[0]
    position = start + kept[0].length
  }
  return out + letters(text.slice(position))
}
