import { toCyrillic } from './cyrillic'

// Kutilgan qiymatlar backend `core.text.cyrillic.to_cyrillic` chiqishidan olingan.
const CASES: Record<string, string> = {
  Oʻzbekiston: 'Ўзбекистон',
  yoʻl: 'йўл',
  'Yoʻlga chiqing': 'Йўлга чиқинг',
  'Ekran {n} ta': 'Экран {n} та',
  'Telegram bot orqali kiring': 'Telegram бот орқали киринг',
  'shahar choyxona': 'шаҳар чойхона',
  maʼlumot: 'маълумот',
  'Cashback balansi': 'Кэшбэк баланси',
  'Payme yoki Click': 'Payme ёки Click',
  Fakultet: 'Факультет',
  '<b>eski</b> <code>/start web</code>': '<b>эски</b> <code>/start web</code>',
  gʻalaba: 'ғалаба',
  'yangi yozuv': 'янги ёзув',
  YANGI: 'ЯНГИ',
  'Shu hafta': 'Шу ҳафта',
  'PDF faylni yuklab oling': 'PDF файлни юклаб олинг',
  Taqdimotlar: 'Тақдимотлар',
  Toʻlov: 'Тўлов',
  'Qaytadan urinish': 'Қайтадан уриниш',
  'ertaga, Ertalab': 'эртага, Эрталаб',
  '1 000 soʻm': '1 000 сўм',
}

describe('toCyrillic', () => {
  it.each(Object.entries(CASES))('%s', (latin, cyrillic) => {
    expect(toCyrillic(latin)).toBe(cyrillic)
  })

  it('leaves an empty string alone', () => {
    expect(toCyrillic('')).toBe('')
  })
})
