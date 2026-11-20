import type { Purpose } from '@/api/types'
import type { TFunction } from '@/i18n'
import { isDefence, isPurpose, purposeLabel, PURPOSES } from '@/lib/labels'

/** Himoyalar (BMI, kurs, magistr) bitta chipda — Kutubxona maketidagi "Himoya". */
const DEFENCES = 'himoya'

/** URL dagi `?janr=` → backendga ketadigan `purpose` lar; notanish qiymat — filtrsiz. */
export function purposesOf(genre: string | null): Purpose[] | null {
  if (genre === DEFENCES) return PURPOSES.filter(isDefence)
  return genre && isPurpose(genre) ? [genre] : null
}

/**
 * Janr chiplari: foydalanuvchi roliga tegishli janrlar (`GET /purposes`: oʻziniki va
 * hammaniki; rol nomaʼlum — hammasi), backend tartibida, himoyalar bitta chipda.
 */
export function genreChips(
  purposes: readonly { key: Purpose; role: string | null }[],
  role: string | null,
): string[] {
  const chips: string[] = []
  for (const { key, role: owner } of purposes) {
    if (role && owner && owner !== role) continue
    const chip = isDefence(key) ? DEFENCES : key
    if (!chips.includes(chip)) chips.push(chip)
  }
  return chips
}

export function genreLabel(genre: string, t: TFunction): string {
  return genre === DEFENCES ? t('library.defences') : purposeLabel(genre, t)
}
