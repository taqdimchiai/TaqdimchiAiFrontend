import type { Purpose } from '@/api/types'
import type { TFunction } from '@/i18n'

/** `api-docs.json` dagi `Purpose` enum. */
export const PURPOSES: readonly Purpose[] = [
  'himoya_bmi',
  'himoya_kurs',
  'himoya_magistr',
  'amaliyot',
  'topshiriq',
  'dars_maktab',
  'dars_oliy',
  'ochiq_dars',
  'erkin',
]

export const isPurpose = (key: string): key is Purpose =>
  (PURPOSES as readonly string[]).includes(key)

/** Backend janr kaliti → matn; notanish kalit — "Erkin mavzu" emas, umumiy soʻz yoʻq: kalitning oʻzi. */
export function purposeLabel(purpose: string, t: TFunction): string {
  return isPurpose(purpose) ? t(`purpose.${purpose}`) : purpose
}

/** `10–14 slayd` (oraliq) yoki `12 slayd`. */
export function slidesLabel(slides: { count: number; max: number | null }, t: TFunction): string {
  return slides.max
    ? t('create.slidesRange', { min: slides.count, max: slides.max })
    : t('create.slidesCount', { count: slides.count })
}
