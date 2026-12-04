import type { DeckLanguage, Purpose, WebJobProgress } from '@/api/types'
import type { MessageKey, TFunction } from '@/i18n'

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

const DECK_LANGUAGES: readonly DeckLanguage[] = [
  'uz',
  'uz_cyrl',
  'uz_new',
  'kaa',
  'ru',
  'en',
  'tg',
  'kk',
  'ky',
  'tk',
  'tr',
  'de',
  'fr',
]

/** Taqdimot tili kaliti → matn; notanish kalit — kalitning oʻzi. */
export function deckLanguageLabel(language: string, t: TFunction): string {
  return (DECK_LANGUAGES as readonly string[]).includes(language)
    ? t(`deckLang.${language as DeckLanguage}`)
    : language
}

/** Himoya janrlari — komissiya savollari faqat shularda (W_Savollar). */
export const isDefence = (purpose: string) => purpose.startsWith('himoya_')

/** Maktab darsi — taqdimot bilan dars ishlanmasi ham keladi (#347, backend `GRADED`). */
export const isSchoolLesson = (purpose: string) =>
  purpose === 'dars_maktab' || purpose === 'ochiq_dars'

/** `progress.step` kaliti → matn; notanish kalit xom chiqmaydi (domain.md). */
export function stepText(step: string | null | undefined, t: TFunction): string {
  const known: Record<string, MessageKey> = {
    queued: 'step.queued',
    step_analysing: 'step.step_analysing',
    step_reading: 'step.step_reading',
    step_planning: 'step.step_planning',
    step_writing: 'step.step_writing',
    step_reviewing: 'step.step_reviewing',
    step_drawing: 'step.step_drawing',
    rendering: 'step.rendering',
  }
  const key = step ? known[step] : undefined
  return t(key ?? 'step.unknown')
}

/** Bosqich matni; matn yozilayotganda qaysi slayd ekani bilan: «7-slayd yozilmoqda · 7/12» (#298). */
export function progressText(
  step: string | null | undefined,
  progress: WebJobProgress | null | undefined,
  t: TFunction,
): string {
  const slide = progress?.slide
  const slides = progress?.slides
  if (step === 'step_writing' && slide && slides) {
    return t('step.writingSlide', { slide: Math.min(slide, slides), slides })
  }
  return stepText(step, t)
}
