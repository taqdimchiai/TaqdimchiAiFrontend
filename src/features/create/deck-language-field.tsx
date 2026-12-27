import { ChevronDown } from 'lucide-react'
import { useEffect, useId, useRef, useState } from 'react'
import type { DeckLanguage } from '@/api/types'
import { ChoiceRow } from '@/components/ui/choice-row'
import { Flag } from '@/components/ui/flag'
import { Sheet } from '@/components/ui/sheet'
import { useT } from '@/i18n'
import { MAIN_LANGUAGES, MORE_LANGUAGES } from './use-create'

/** Til nomi oʻz tilida — tarjima qilinmaydi (`LANGUAGE_NAMES` kabi), shuning uchun lugʻatda emas. */
const NATIVE_NAMES: Partial<Record<DeckLanguage, string>> = {
  uz: 'Oʻzbekcha',
  uz_cyrl: 'Ўзбекча',
  kaa: 'Qaraqalpaqsha',
  ru: 'Русский',
  en: 'English',
  tg: 'Тоҷикӣ',
  kk: 'Қазақша',
  ky: 'Кыргызча',
  tk: 'Türkmençe',
  tr: 'Türkçe',
  de: 'Deutsch',
  fr: 'Français',
}

/** Taqdimot tili: maydon koʻrinishidagi tugma va bayroqli roʻyxat oynasi. */
export function DeckLanguageField({
  language,
  onLanguage,
}: {
  language: DeckLanguage
  onLanguage: (language: DeckLanguage) => void
}) {
  const t = useT()
  const [open, setOpen] = useState(false)
  const id = useId()

  return (
    <div className="flex flex-col gap-1.5">
      <span id={`${id}-label`} className="text-caption text-ink-muted">
        {t('create.languageTitle')}
      </span>
      <button
        type="button"
        id={`${id}-button`}
        aria-haspopup="dialog"
        aria-labelledby={`${id}-label ${id}-button`}
        onClick={() => setOpen(true)}
        className="flex min-h-13 w-full max-w-90 items-center gap-3 rounded-md border border-line-strong bg-surface-raised px-3 text-left text-body-strong text-ink hover:bg-surface-sunken"
      >
        <Flag language={language} className="size-7" />
        <span className="min-w-0 flex-1">{t(`deckLang.${language}`)}</span>
        <ChevronDown aria-hidden="true" size={18} strokeWidth={2} className="text-ink-muted" />
      </button>
      <Sheet open={open} onClose={() => setOpen(false)} title={t('create.languageTitle')}>
        <LanguageList
          language={language}
          onPick={(value) => {
            onLanguage(value)
            setOpen(false)
          }}
        />
      </Sheet>
    </div>
  )
}

function LanguageList({
  language,
  onPick,
}: {
  language: DeckLanguage
  onPick: (language: DeckLanguage) => void
}) {
  const t = useT()
  const moreId = useId()
  const picked = useRef<HTMLButtonElement>(null)

  // Tanlangan til roʻyxat pastida boʻlishi mumkin; oyna shu effektdan keyin ochiladi — keyingi kadrda.
  useEffect(() => {
    const frame = requestAnimationFrame(() =>
      picked.current?.scrollIntoView?.({ block: 'nearest' }),
    )
    return () => cancelAnimationFrame(frame)
  }, [])

  const rows = (languages: readonly DeckLanguage[]) => (
    <div className="divide-y divide-surface-sunken overflow-hidden rounded-lg border border-line">
      {languages.map((it) => (
        <ChoiceRow
          key={it}
          ref={it === language ? picked : undefined}
          on={it === language}
          onPick={() => onPick(it)}
          icon={<Flag language={it} className="size-8" />}
          title={t(`deckLang.${it}`)}
          sub={NATIVE_NAMES[it]}
        />
      ))}
    </div>
  )

  return (
    <div
      role="radiogroup"
      aria-label={t('create.languageTitle')}
      className="flex flex-col gap-2 px-3 pb-2"
    >
      {rows(MAIN_LANGUAGES)}
      <div role="group" aria-labelledby={moreId} className="flex flex-col gap-2">
        <h3 id={moreId} className="px-1 pt-3 text-caption text-ink-muted">
          {t('create.moreLanguages')}
        </h3>
        {rows(MORE_LANGUAGES)}
      </div>
    </div>
  )
}
