import { Check, ChevronDown, Copy } from 'lucide-react'
import { useId, useState } from 'react'
import { useParams } from 'react-router-dom'
import { errorMessage } from '@/api/errors'
import type { DefenceQuestion } from '@/api/types'
import { PageSkeleton } from '@/components/page-skeleton'
import { Button } from '@/components/ui/button'
import { useT } from '@/i18n'
import { purposeLabel } from '@/lib/labels'
import { BackToLibrary, DeckMissing } from './library-deck-page'
import { useLibraryDeck, useQuestions } from './use-library'

/** `/taqdimotlar/:id/savollar` — W_Savollar / D_W_Savollar: komissiya savollari. */
export function QuestionsPage() {
  const { id = '' } = useParams()
  const t = useT()
  const { query, deck } = useLibraryDeck(id)
  const questions = useQuestions(id)

  if (query.isPending || questions.isPending) {
    return <PageSkeleton label={t('library.questions')} />
  }
  if (query.isError || !deck) {
    return <DeckMissing error={query.error} onRetry={() => void query.refetch()} />
  }

  const items = questions.data?.questions ?? []

  return (
    <div className="mx-auto flex w-full max-w-220 flex-col gap-4 md:gap-6">
      <BackToLibrary to={`/taqdimotlar/${deck.id}`} />

      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex max-w-150 flex-col gap-1.5 px-1 md:px-0">
          <span className="text-caption text-ink-muted">
            {deck.topic} · {purposeLabel(deck.purpose, t)}
          </span>
          <h1 className="text-h2 md:text-h1">{t('library.questions')}</h1>
          <p className="text-body text-ink-muted">{t('questions.lead')}</p>
        </div>
        {items.length > 0 && (
          // `hidden` ni Button'ning `inline-flex` i bosib ketadi — oʻram yashiradi.
          <div className="hidden md:block">
            <CopyAll items={items} />
          </div>
        )}
      </div>

      {questions.isError ? (
        <div role="alert" className="flex flex-col items-start gap-3">
          <p className="text-body text-ink">{errorMessage(questions.error, t)}</p>
          <Button variant="secondary" onClick={() => void questions.refetch()}>
            {t('action.retry')}
          </Button>
        </div>
      ) : items.length === 0 ? (
        <p className="rounded-lg border border-line bg-surface-raised p-5 text-body text-ink-muted">
          {t('questions.empty')}
        </p>
      ) : (
        <>
          <Accordion items={items} />
          <CopyAll items={items} className="md:hidden" />
        </>
      )}
      <p className="text-center text-caption text-ink-muted md:text-left">{t('questions.note')}</p>
    </div>
  )
}

function Accordion({ items }: { items: DefenceQuestion[] }) {
  const [open, setOpen] = useState(0)
  const base = useId()
  return (
    <ul className="flex flex-col gap-2 md:gap-2.5">
      {items.map((item, index) => {
        const expanded = index === open
        const panel = `${base}-${index}`
        return (
          <li
            key={index}
            className="overflow-hidden rounded-lg border border-line bg-surface-raised"
          >
            <button
              type="button"
              aria-expanded={expanded}
              aria-controls={panel}
              onClick={() => setOpen(expanded ? -1 : index)}
              className="flex w-full items-start gap-3 px-4 py-3.5 text-left text-ink md:gap-4 md:px-5 md:py-4.5"
            >
              <span className="flex size-7 shrink-0 items-center justify-center rounded-pill bg-brand-soft text-caption font-bold text-brand-strong md:size-8">
                {index + 1}
              </span>
              <span className="flex-1 pt-0.5 text-body-strong font-bold">{item.question}</span>
              <ChevronDown
                aria-hidden="true"
                size={18}
                className={`mt-1 shrink-0 text-ink-muted transition-transform ${expanded ? 'rotate-180' : ''}`}
              />
            </button>
            {expanded && (
              <p id={panel} className="px-4 pb-4 pl-14 text-body text-ink md:px-5 md:pb-5 md:pl-17">
                {item.answer}
              </p>
            )}
          </li>
        )
      })}
    </ul>
  )
}

/** Hammasini nusxalash — savol va javob, raqami bilan, oddiy matn. */
function CopyAll({ items, className = '' }: { items: DefenceQuestion[]; className?: string }) {
  const t = useT()
  const [copied, setCopied] = useState(false)
  const copy = async () => {
    const text = items
      .map((item, index) => `${index + 1}. ${item.question}\n${item.answer}`)
      .join('\n\n')
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      // Clipboard yopiq (http yoki ruxsat yoʻq) — tugma oʻz holicha qoladi.
    }
  }
  return (
    <Button variant="secondary" className={`min-h-13 ${className}`} onClick={() => void copy()}>
      {copied ? (
        <Check aria-hidden="true" size={20} />
      ) : (
        <Copy aria-hidden="true" size={20} strokeWidth={1.75} />
      )}
      <span aria-live="polite">{copied ? t('questions.copied') : t('questions.copy')}</span>
    </Button>
  )
}
