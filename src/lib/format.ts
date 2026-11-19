import type { MessageKey, TFunction } from '@/i18n'

/** Raqam guruhlari orasida boʻlinmas boʻshliq: summa qatorga boʻlinib ketmasin. */
const GROUP = ' '

/** Butun soʻm → `12 000 soʻm` (tanlangan tilda). Pul faqat shu funksiya bilan koʻrsatiladi. */
export function formatSom(amount: number, t: TFunction): string {
  const sign = amount < 0 ? '−' : ''
  const digits = Math.abs(Math.trunc(amount))
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, GROUP)
  return t('money.som', { amount: sign + digits })
}

/**
 * ISO sana → `18-noyabr` (shu yil) yoki `18-noyabr, 2025` — tanlangan tilda.
 * Oy nomlari lugʻatdan: brauzerlarning `Intl` i oʻzbekcha oylarni bilmaydi (`M11 18`).
 */
export function formatDate(iso: string, t: TFunction, now: Date = new Date()): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ''
  const args = {
    day: date.getDate(),
    month: t(`month.${date.getMonth() + 1}` as MessageKey),
    year: date.getFullYear(),
  }
  return t(date.getFullYear() === now.getFullYear() ? 'date.dayMonth' : 'date.dayMonthYear', args)
}
