import { ChevronDown } from 'lucide-react'
import { useId, useState, type ReactNode } from 'react'
import type { DeckLanguage, Density, WebMe, WebPricing } from '@/api/types'
import { useT } from '@/i18n'
import { formatSom } from '@/lib/format'
import { formFields } from '@/lib/me'
import { MAIN_LANGUAGES, MORE_LANGUAGES } from './use-create'

const DENSITIES: readonly Density[] = ['qisqa', 'orta', 'batafsil']

export interface SummaryAnswer {
  question: string
  answer: string
  edit: () => void
}

/** Javoblar roʻyxati va «Qoʻshimcha sozlamalar» (til, matn zichligi, AI rasm, titul). */
export function SummaryCard({
  answers,
  me,
  pricing,
  language,
  onLanguage,
  density,
  onDensity,
  aiImages,
  onAiImages,
  onEditTitle,
}: {
  answers: SummaryAnswer[]
  me: WebMe
  pricing: WebPricing
  language: DeckLanguage
  onLanguage: (language: DeckLanguage) => void
  density: Density | null
  onDensity: (density: Density) => void
  aiImages: boolean
  onAiImages: (on: boolean) => void
  onEditTitle: () => void
}) {
  const t = useT()
  const [open, setOpen] = useState(false)
  const panelId = useId()
  const densityId = useId()
  const aiId = useId()
  const aiOnSale = pricing.ai_images_price > 0

  const titleSummary =
    formFields(me)
      .map((field) => me.profile[field]?.trim())
      .filter(Boolean)
      .slice(0, 3)
      .join(' · ') || t('deck.titleEmpty')

  return (
    <div className="flex flex-col overflow-hidden rounded-lg border border-line bg-surface-raised">
      <ul>
        {answers.map(({ question, answer, edit }) => (
          <li
            key={question}
            className="flex min-h-16 items-center gap-3 border-b border-surface-sunken py-2 pr-2 pl-4 md:gap-4 md:pr-3 md:pl-6"
          >
            <span className="flex min-w-0 flex-1 flex-col md:flex-row md:items-center md:gap-4">
              <span className="text-caption text-ink-muted md:w-30 md:shrink-0 md:text-body">
                {question}
              </span>
              <span className="min-w-0 text-body-strong break-words">{answer}</span>
            </span>
            <button
              type="button"
              onClick={edit}
              aria-label={`${t('deck.change')}: ${question}`}
              className="min-h-11 shrink-0 rounded-sm px-3 text-caption text-brand-strong hover:bg-brand-soft"
            >
              {t('deck.change')}
            </button>
          </li>
        ))}
      </ul>

      <button
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen(!open)}
        className="flex min-h-16 items-center gap-3 py-2 pr-4 pl-4 text-left md:pl-6"
      >
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="text-body-strong">{t('create.extra')}</span>
          <span className="text-caption text-ink-muted">
            {t('deck.extraSummary', {
              density: t(`density.${density ?? 'orta'}`),
              ai: aiImages ? t('deck.yes') : t('deck.no'),
            })}
          </span>
        </span>
        <ChevronDown
          aria-hidden="true"
          size={18}
          strokeWidth={2}
          className={`text-ink-muted transition-transform ${open ? 'rotate-180' : ''}`}
        />
      </button>

      {open && (
        <div
          id={panelId}
          className="flex flex-col gap-5 border-t border-surface-sunken px-4 pt-4 pb-5 md:px-6"
        >
          <label className="flex flex-col gap-1.5">
            <span className="text-caption text-ink-muted">{t('create.languageTitle')}</span>
            <select
              value={language}
              onChange={(event) => onLanguage(event.target.value as DeckLanguage)}
              className="min-h-12 max-w-90 rounded-md border border-line-strong bg-surface-raised px-3 text-body text-ink"
            >
              {MAIN_LANGUAGES.map((it) => (
                <option key={it} value={it}>
                  {t(`deckLang.${it}`)}
                </option>
              ))}
              <optgroup label={t('create.moreLanguages')}>
                {MORE_LANGUAGES.map((it) => (
                  <option key={it} value={it}>
                    {t(`deckLang.${it}`)}
                  </option>
                ))}
              </optgroup>
            </select>
          </label>

          <div className="flex flex-col gap-1.5">
            <span id={densityId} className="text-caption text-ink-muted">
              {t('deck.density')}
            </span>
            <div
              role="radiogroup"
              aria-labelledby={densityId}
              className="grid max-w-105 grid-cols-3 gap-1 rounded-md bg-surface-sunken p-1"
            >
              {DENSITIES.map((value) => {
                const on = (density ?? 'orta') === value
                return (
                  <button
                    key={value}
                    type="button"
                    role="radio"
                    aria-checked={on}
                    onClick={() => onDensity(value)}
                    className={`min-h-11 rounded-sm text-caption ${
                      on ? 'bg-surface-raised text-ink' : 'text-ink-muted'
                    }`}
                  >
                    {t(`density.${value}`)}
                  </button>
                )
              })}
            </div>
          </div>

          {aiOnSale && (
            <Row
              title={<span id={aiId}>{t('deck.aiImages')}</span>}
              sub={t('deck.aiImagesHint', { price: formatSom(pricing.ai_images_price, t) })}
            >
              <button
                type="button"
                role="switch"
                aria-checked={aiImages}
                aria-labelledby={aiId}
                onClick={() => onAiImages(!aiImages)}
                className={`flex h-8 w-13 shrink-0 items-center rounded-pill p-0.75 transition-colors ${
                  aiImages ? 'justify-end bg-brand' : 'justify-start bg-line-strong'
                }`}
              >
                <span aria-hidden="true" className="size-6.5 rounded-pill bg-surface-raised" />
              </button>
            </Row>
          )}

          {/* Titulni oʻchirish kaliti backendni kutadi (#306) — hozircha faqat tahrirlash. */}
          <Row title={t('deck.titlePage')} sub={titleSummary}>
            <button
              type="button"
              onClick={onEditTitle}
              className="min-h-11 shrink-0 rounded-sm px-3 text-caption text-brand-strong hover:bg-brand-soft"
            >
              {t('deck.change')}
            </button>
          </Row>
        </div>
      )}
    </div>
  )
}

function Row({ title, sub, children }: { title: ReactNode; sub: string; children: ReactNode }) {
  return (
    <div className="flex items-center gap-3">
      <span className="flex min-w-0 flex-1 flex-col gap-px">
        <span className="text-body-strong">{title}</span>
        <span className="truncate text-caption text-ink-muted">{sub}</span>
      </span>
      {children}
    </div>
  )
}

/** Narx boʻlaklari: hajm, AI rasmlar (yoqilgan boʻlsa), jami — taxminiy. */
export function PriceList({
  sizeLabel,
  sizePrice,
  aiPrice,
}: {
  sizeLabel: string
  sizePrice: number
  aiPrice: number | null
}) {
  const t = useT()
  const rows: [string, string][] = [[sizeLabel, formatSom(sizePrice, t)]]
  if (aiPrice !== null) rows.push([t('deck.aiImages'), `+${formatSom(aiPrice, t)}`])
  return (
    <dl
      aria-label={t('create.priceLabel')}
      className="divide-y divide-surface-sunken rounded-lg border border-line bg-surface-raised px-4 py-1.5 md:px-6"
    >
      {rows.map(([label, value]) => (
        <div key={label} className="flex justify-between gap-3 py-2.5">
          <dt className="text-body text-ink-muted">{label}</dt>
          <dd className="text-body">{value}</dd>
        </div>
      ))}
      <div className="flex justify-between gap-3 py-2.5 text-h3">
        <dt>{t('create.total')}</dt>
        <dd>{formatSom(sizePrice + (aiPrice ?? 0), t)}</dd>
      </div>
    </dl>
  )
}
