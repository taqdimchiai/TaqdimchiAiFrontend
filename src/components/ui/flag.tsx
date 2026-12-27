import de from '@/assets/flags/de.svg'
import fr from '@/assets/flags/fr.svg'
import gb from '@/assets/flags/gb.svg'
import kaa from '@/assets/flags/kaa.svg'
import kg from '@/assets/flags/kg.svg'
import kz from '@/assets/flags/kz.svg'
import ru from '@/assets/flags/ru.svg'
import tj from '@/assets/flags/tj.svg'
import tm from '@/assets/flags/tm.svg'
import tr from '@/assets/flags/tr.svg'
import uz from '@/assets/flags/uz.svg'
import type { DeckLanguage } from '@/api/types'

const FLAGS: Record<DeckLanguage, string> = {
  uz,
  uz_cyrl: uz,
  uz_new: uz,
  kaa,
  ru,
  en: gb,
  tg: tj,
  kk: kz,
  ky: kg,
  tk: tm,
  tr,
  de,
  fr,
}

/**
 * Til bayrogʻi — bezak, yonida doim til nomi turadi. Emoji emas: Windows bayroq
 * emojilarini harf qilib koʻrsatadi. Rasmlar — circle-flags (MIT), `kaa` oʻzimizniki.
 */
export function Flag({ language, className }: { language: DeckLanguage; className: string }) {
  return (
    <img
      src={FLAGS[language]}
      alt=""
      className={`shrink-0 rounded-pill ring-1 ring-line ${className}`}
    />
  )
}
