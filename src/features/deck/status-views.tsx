import { Check, Download, Layers } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { errorMessage } from '@/api/errors'
import type { WebGeneration, WebMe } from '@/api/types'
import { DeckRating } from '@/components/deck-rating'
import { FlowSteps } from '@/components/flow-steps'
import { SlidesMotif } from '@/components/slides-motif'
import { ConfirmSheet } from '@/components/confirm-sheet'
import { Button } from '@/components/ui/button'
import { useT, type MessageKey } from '@/i18n'
import { downloadDeck } from '@/lib/download'
import { formatSom } from '@/lib/format'
import { progressText, purposeLabel, slidesLabel } from '@/lib/labels'
import { Spark } from './deck-parts'
import { useCancel, useRetry } from './use-deck'

/** Tayyorlanish bosqichlari (Tayyor "ishlanmoqda"): `progress.step` qaysi bosqichda ekanini aytadi. */
const PHASES: readonly { label: MessageKey; steps: readonly string[] }[] = [
  { label: 'deck.phasePlan', steps: [] },
  { label: 'deck.phaseWriting', steps: ['queued', 'step_writing', 'step_reviewing'] },
  { label: 'deck.phaseDrawing', steps: ['step_drawing'] },
  { label: 'deck.phaseRender', steps: ['rendering'] },
]

function phaseOf(deck: WebGeneration): number {
  if (deck.status === 'rendering') return 3
  const step = deck.progress?.step ?? 'queued'
  const index = PHASES.findIndex((phase) => phase.steps.includes(step))
  return index < 0 ? 1 : index
}

function Meta({ deck }: { deck: WebGeneration }) {
  const t = useT()
  return (
    <p className="text-body text-ink-muted">
      {deck.topic} · {purposeLabel(deck.purpose, t)}
    </p>
  )
}

/** Tayyor (ishlanmoqda) / M_Tayyor: bosqichlar va "Toʻxtatish". */
export function WorkingView({ deck }: { deck: WebGeneration }) {
  const t = useT()
  const cancel = useCancel(deck.id)
  const [asking, setAsking] = useState(false)
  const current = phaseOf(deck)

  return (
    <div className="mx-auto flex w-full max-w-170 flex-col gap-6 md:mt-6">
      {/* Tayyor (kompyuter) da bosqichlar yoʻq — faqat M_Tayyor da. */}
      <FlowSteps step={4} className="px-1 md:hidden" />
      <div className="flex flex-col gap-2 px-1 md:px-0">
        <h1 className="text-h2 md:text-h1">{t('deck.workingTitle')}</h1>
        <Meta deck={deck} />
      </div>

      <section className="flex flex-col gap-4 rounded-lg border border-line bg-surface-raised p-5 md:p-6">
        <div role="status" className="flex flex-col gap-1">
          <p className="inline-flex items-center gap-2 text-h3">
            <Spark className="size-4" />
            {progressText(
              deck.status === 'rendering' ? 'rendering' : deck.progress?.step,
              deck.progress,
              t,
            )}
          </p>
          <p className="text-caption text-ink-muted">{t('deck.workingNote')}</p>
        </div>
        <ol className="flex flex-col gap-2.5">
          {PHASES.map((phase, index) => {
            const done = index < current
            const now = index === current
            return (
              <li
                key={phase.label}
                aria-current={now ? 'step' : undefined}
                className={`flex items-center gap-3 text-body ${
                  done ? 'text-ink' : now ? 'text-body-strong text-brand-strong' : 'text-ink-muted'
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`flex size-6 shrink-0 items-center justify-center rounded-pill ${
                    done
                      ? 'bg-success text-surface-raised'
                      : now
                        ? 'animate-pulse bg-brand-soft'
                        : 'border border-line'
                  }`}
                >
                  {done && <Check size={14} strokeWidth={3} />}
                </span>
                {t(phase.label)}
              </li>
            )
          })}
        </ol>
      </section>

      <Button
        variant="ghost"
        className="self-center text-ink-muted"
        onClick={() => setAsking(true)}
      >
        {t('deck.stop')}
      </Button>

      <ConfirmSheet
        open={asking}
        onClose={() => setAsking(false)}
        title={t('deck.stopTitle')}
        text={t('deck.stopText')}
        confirm={t('deck.stopConfirm')}
        pending={cancel.isPending}
        onConfirm={() => cancel.mutate(undefined, { onSuccess: () => setAsking(false) })}
        error={
          cancel.isError ? (
            <p role="alert" className="text-caption text-danger">
              {errorMessage(cancel.error, t)}
            </p>
          ) : undefined
        }
      />
    </div>
  )
}

/** Tayyor / M_Tayyor (tayyor): yuklab olish, yechilgan summa, bepul amallar — Taqdimotlarda. */
export function ReadyView({ deck, me }: { deck: WebGeneration; me: WebMe | undefined }) {
  const t = useT()
  const [downloading, setDownloading] = useState(false)
  const [failure, setFailure] = useState<unknown>(null)

  const download = async () => {
    setDownloading(true)
    setFailure(null)
    try {
      await downloadDeck(deck.id, `${deck.topic.slice(0, 80)}.pptx`)
    } catch (error) {
      setFailure(error)
    } finally {
      setDownloading(false)
    }
  }

  return (
    <div className="mx-auto flex w-full max-w-170 flex-col gap-6 md:mt-6">
      <div className="flex flex-col gap-2 px-1 md:px-0">
        <h1 className="text-h2 md:text-h1">{t('deck.readyTitle')}</h1>
        <Meta deck={deck} />
      </div>

      <section className="flex flex-col gap-4 rounded-lg border border-line bg-surface-raised p-5 md:p-6">
        <div className="flex items-center gap-4">
          <SlidesMotif className="h-14 w-auto shrink-0" />
          <p className="text-body-strong">
            {t('deck.readyMeta', {
              slides: slidesLabel({ count: deck.slide_count, max: deck.slide_max }, t),
            })}
          </p>
        </div>
        {deck.has_file && (
          <Button
            className="min-h-14 md:min-h-13"
            disabled={downloading}
            onClick={() => void download()}
          >
            <Download aria-hidden="true" size={20} />
            {t('deck.download')}
          </Button>
        )}
        {failure !== null && (
          <p role="alert" className="text-caption text-danger">
            {errorMessage(failure, t)}
          </p>
        )}
        {me && deck.charge > 0 && (
          <p className="text-center text-caption text-ink-muted">
            {t('deck.charged', {
              charge: formatSom(deck.charge, t),
              balance: formatSom(me.balance + me.cashback, t),
            })}
          </p>
        )}
      </section>

      <section className="flex flex-col gap-3 rounded-lg bg-brand-soft p-5">
        <p className="text-body text-ink">{t('deck.freeNote')}</p>
        <Link
          to={`/taqdimotlar/${deck.id}`}
          className="inline-flex min-h-11 items-center gap-2 self-start text-body-strong text-brand-strong"
        >
          <Layers aria-hidden="true" size={18} />
          {t('deck.openInLibrary')}
        </Link>
      </section>

      <DeckRating deckId={deck.id} />
    </div>
  )
}

/** N_GenXato: reja saqlangan boʻlsa qayta urinish bepul; pul yechilmagan. */
export function FailedView({ deck, onRetried }: { deck: WebGeneration; onRetried: () => void }) {
  const t = useT()
  const retry = useRetry(deck.id)
  const kept = deck.progress?.outline_kept === true

  return (
    <Centered>
      <SlidesMotif className="h-24 w-auto opacity-60 grayscale" />
      <div className="flex flex-col gap-2">
        <h1 className="text-h2">{t('deck.failedTitle')}</h1>
        <p className="text-body text-ink-muted">
          {t(kept ? 'deck.failedKept' : 'deck.failedPlan')}
        </p>
      </div>
      <span className="inline-flex items-center gap-2 rounded-pill border border-line bg-surface-raised px-3.5 py-2 text-caption text-success">
        <Check aria-hidden="true" size={16} strokeWidth={2.5} />
        {t('deck.notCharged')}
      </span>
      {retry.isError && (
        <p role="alert" className="text-caption text-danger">
          {errorMessage(retry.error, t)}
        </p>
      )}
      <div className="flex w-full flex-col gap-1">
        <Button
          className="min-h-14"
          disabled={retry.isPending}
          onClick={() => retry.mutate(undefined, { onSuccess: onRetried })}
        >
          {t(kept ? 'deck.retryFree' : 'action.retry')}
        </Button>
        <Link
          to="/"
          className="flex min-h-12 items-center justify-center text-body-strong text-brand-strong"
        >
          {t('deck.newDeck')}
        </Link>
      </div>
    </Centered>
  )
}

export function CancelledView() {
  const t = useT()
  return (
    <Centered>
      <SlidesMotif className="h-24 w-auto opacity-60" />
      <div className="flex flex-col gap-2">
        <h1 className="text-h2">{t('deck.cancelledTitle')}</h1>
        <p className="text-body text-ink-muted">{t('deck.cancelledText')}</p>
      </div>
      <Link
        to="/"
        className="flex min-h-14 w-full items-center justify-center rounded-md bg-brand text-body-strong text-on-brand hover:bg-brand-strong"
      >
        {t('deck.newDeck')}
      </Link>
    </Centered>
  )
}

function Centered({ children }: { children: ReactNode }) {
  return (
    <div className="mx-auto flex min-h-[70dvh] w-full max-w-100 flex-col items-center justify-center gap-5 text-center">
      {children}
    </div>
  )
}
