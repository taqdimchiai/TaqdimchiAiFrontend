import type { TFunction } from '@/i18n'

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
