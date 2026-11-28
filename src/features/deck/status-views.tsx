import {
  Check,
  ChevronRight,
  Download,
  FileDown,
  FileText,
  MessagesSquare,
  Palette,
  PencilLine,
} from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { errorMessage } from '@/api/errors'
import type { DeckFormat, WebGeneration, WebMe } from '@/api/types'
import { ConfirmSheet } from '@/components/confirm-sheet'
import { DeckRating } from '@/components/deck-rating'
import { FlowSteps } from '@/components/flow-steps'
import { SlidesMotif } from '@/components/slides-motif'
import { Button } from '@/components/ui/button'
import { FROM_DOCUMENT } from '@/features/create/use-create'
import { DeckThumb } from '@/features/library/deck-actions'
import { usePdfFile, useResend } from '@/features/library/use-library'
import { useT, type MessageKey } from '@/i18n'
import { downloadDeck } from '@/lib/download'
import { formatSom } from '@/lib/format'
import { isDefence, isPurpose, progressText, purposeLabel, slidesLabel } from '@/lib/labels'
import { useCancel, useRetry } from './use-deck'

interface Phase {
  label: MessageKey
  short: MessageKey
  /** `progress.step` kalitlari — shu bosqichda ekanini bildiradi. */
  steps: readonly string[]
}

const PLAN: Phase = { label: 'deck.phasePlan', short: 'deck.phasePlanShort', steps: [] }
// Faqat fayldan tayyorlanadigan janrlarda (himoya, amaliyot) — ish oʻqiladi.
const SOURCE: Phase = {
  label: 'deck.phaseSource',
  short: 'deck.phaseSourceShort',
  steps: ['step_reading', 'step_analysing'],
}
const WRITING: Phase = {
  label: 'deck.phaseWriting',
  short: 'deck.phaseWritingShort',
  steps: ['queued', 'step_writing', 'step_reviewing'],
}
const DRAWING: Phase = {
  label: 'deck.phaseDrawing',
  short: 'deck.phaseDrawingShort',
  steps: ['step_drawing'],
}
const RENDER: Phase = {
  label: 'deck.phaseRender',
  short: 'deck.phaseRenderShort',
  steps: ['rendering'],
}

/** Tayyorlanish bosqichlari (Tayyor "tayyorlanmoqda"): janrga qarab 4 yoki 5 ta. */
function phasesOf(deck: WebGeneration): readonly Phase[] {
  const fromDocument = isPurpose(deck.purpose) && FROM_DOCUMENT.has(deck.purpose)
  return fromDocument ? [PLAN, SOURCE, WRITING, DRAWING, RENDER] : [PLAN, WRITING, DRAWING, RENDER]
}

function stepOf(deck: WebGeneration): string {
  return deck.status === 'rendering' ? 'rendering' : (deck.progress?.step ?? 'queued')
}

/** `7-slayd` yozilayotgan boʻlsa — `{slide, slides}`; aks holda `null`. */
function writingOf(deck: WebGeneration): { slide: number; slides: number } | null {
  const slide = deck.progress?.slide
  const slides = deck.progress?.slides
  if (stepOf(deck) !== 'step_writing' || !slide || !slides) return null
  return { slide: Math.min(slide, slides), slides }
}

function Meta({ deck }: { deck: WebGeneration }) {
  const t = useT()
  return (
    <p className="text-body text-ink-muted">
      {deck.topic} · {purposeLabel(deck.purpose, t)}
    </p>
  )
}

/** Tayyor / M_Tayyor (tayyorlanmoqda): progress chizigʻi, bosqichlar va "Toʻxtatish". */
export function WorkingView({ deck }: { deck: WebGeneration }) {
  const t = useT()
  const cancel = useCancel(deck.id)
  const [asking, setAsking] = useState(false)

  const phases = phasesOf(deck)
  const step = stepOf(deck)
  const found = phases.findIndex((phase) => phase.steps.includes(step))
  // Notanish qadam (masalan `step_models`) — matn yozilayotgan bosqich deb olinadi.
  const current = found < 0 ? phases.indexOf(WRITING) : found
  const writing = writingOf(deck)
  // Bosqichlar teng boʻlak; matn bosqichida — yozilgan slaydlar ulushi bilan.
  const share = writing ? (writing.slide - 1) / writing.slides : 0.5
  const percent = Math.round(((current + share) / phases.length) * 100)
  const status = progressText(step, deck.progress, t)

  return (
    <div className="mx-auto flex w-full max-w-280 flex-col gap-6 md:mt-6 md:gap-8">
      {/* Tayyor (kompyuter) da bosqichlar yoʻq — faqat M_Tayyor da. */}
      <FlowSteps step={4} className="px-1 md:hidden" />
      <div className="flex flex-col gap-2 px-1 md:px-0">
        <h1 className="text-h2 md:text-h1">{t('deck.workingTitle')}</h1>
        <Meta deck={deck} />
      </div>

      <div className="flex flex-col gap-6 md:flex-row md:items-stretch">
        <section
          aria-label={t('deck.progressLabel')}
          className="flex min-w-0 flex-col items-center gap-6 text-center md:flex-[999_1_520px] md:items-stretch md:rounded-lg md:border md:border-line md:bg-surface-raised md:p-8 md:text-left"
        >
          <div className="flex flex-col items-center gap-6 md:flex-row md:gap-5">
            <SlidesMotif className="h-27 w-auto shrink-0 md:h-14" />
            <div role="status" className="flex flex-col gap-1.5 md:gap-1">
              <p className="text-h3">{status}</p>
              <p className="text-body text-ink-muted">{t('deck.workingNote')}</p>
            </div>
          </div>

          <div
            role="progressbar"
            aria-label={t('deck.progressLabel')}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={percent}
            aria-valuetext={writing ? t('deck.progressValue', writing) : status}
            className="h-2 w-full overflow-hidden rounded-pill bg-surface-sunken"
          >
            <div
              className="h-full rounded-pill bg-brand transition-[width] duration-500"
              // Dinamik kenglik — inline style ruxsat etilgan yagona holat.
              style={{ width: `${percent}%` }}
            />
          </div>

          {/* M_Tayyor: bosqichlar bitta qatorda. */}
          <p className="flex flex-wrap justify-center gap-x-1.5 text-caption text-ink-muted md:hidden">
            {phases.map((phase, index) => (
              <span key={phase.short} className="inline-flex items-center gap-1">
                {index > 0 && <span aria-hidden="true">·</span>}
                <span className={index === current ? 'text-ink' : undefined}>
                  {phase === WRITING && index === current && writing
                    ? t('deck.phaseWritingShortNow', writing)
                    : t(phase.short)}
                </span>
                {index < current && (
                  <Check aria-hidden="true" size={14} strokeWidth={2.5} className="text-success" />
                )}
              </span>
            ))}
          </p>

          {/* Tayyor (kompyuter): bosqichlar roʻyxati. */}
          <ol aria-label={t('deck.phases')} className="hidden flex-col gap-3 md:flex">
            {phases.map((phase, index) => {
              const done = index < current
              const now = index === current
              return (
                <li
                  key={phase.label}
                  aria-current={now ? 'step' : undefined}
                  className={`flex items-center gap-3 text-body ${
                    now ? 'text-body-strong text-ink' : done ? 'text-ink' : 'text-ink-muted'
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className={`flex size-6 shrink-0 items-center justify-center rounded-pill ${
                      done
                        ? 'bg-success text-surface-raised'
                        : now
                          ? 'border-2 border-brand'
                          : 'border-2 border-line'
                    }`}
                  >
                    {done && <Check size={14} strokeWidth={2.5} />}
                    {now && <span className="size-2 animate-pulse rounded-pill bg-brand" />}
                  </span>
                  {phase === WRITING && now && writing
                    ? t('deck.phaseWritingNow', writing)
                    : t(phase.label)}
                </li>
              )
            })}
          </ol>

          <Button
            variant="secondary"
            className="mt-auto text-danger max-md:min-h-12 max-md:border-0 max-md:bg-transparent md:mt-0 md:self-start"
            onClick={() => setAsking(true)}
          >
            {t('deck.stop')}
          </Button>
        </section>

        <aside className="hidden min-w-0 flex-col gap-3 rounded-lg bg-brand-soft p-6 md:flex md:flex-[1_1_280px]">
          <p className="text-caption text-brand-strong">{t('deck.tipLabel')}</p>
          <p className="text-h3 font-medium">{t('deck.tip')}</p>
        </aside>
      </div>

      <ConfirmSheet
        open={asking}
        onClose={() => setAsking(false)}
        title={t('deck.stopTitle')}
        text={t('deck.stopText')}
        confirm={t('deck.stopConfirm')}
        keep={t('deck.stopKeep')}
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

/**
 * .pptx va PDF — bitta joyda, xato yoki "PDF tayyorlanmoqda" xabari bilan. PDF — versiyaning
 * fayli (#327): buyurtmadan keyin shu sahifada kutiladi, kelganda tugma yuklab olishga aylanadi.
 */
function useReadyActions(deck: WebGeneration) {
  const t = useT()
  const pdf = usePdfFile(deck.id)
  const [downloading, setDownloading] = useState(false)
  const [problem, setProblem] = useState<unknown>(null)

  const download = async (format: DeckFormat) => {
    setProblem(null)
    setDownloading(true)
    try {
      await downloadDeck(deck.id, `${deck.topic.slice(0, 80)}.${format}`, format)
    } catch (error) {
      setProblem(error)
    } finally {
      setDownloading(false)
    }
  }

  const onPdf = () => {
    if (pdf.ready) return void download('pdf')
    setProblem(null)
    pdf.make(undefined, { onError: setProblem })
  }

  const feedback: ReactNode =
    problem !== null ? (
      <p role="alert" className="text-caption text-danger">
        {errorMessage(problem, t)}
      </p>
    ) : pdf.making || pdf.late ? (
      <p role="status" className="text-caption text-ink-muted">
        {t(pdf.late ? 'library.pdfLate' : 'library.pdfMakingNote')}
      </p>
    ) : null

  return {
    download: () => void download('pptx'),
    downloading,
    onPdf,
    pdfReady: pdf.ready,
    pdfMaking: pdf.making,
    pdfDisabled: pdf.pending || pdf.making || (pdf.ready && downloading),
    feedback,
  }
}

/** Tayyor / M_Tayyor (tayyor): koʻrinish, yuklab olish, bepul oʻzgartirishlar va baho. */
export function ReadyView({ deck, me }: { deck: WebGeneration; me: WebMe | undefined }) {
  const t = useT()
  const actions = useReadyActions(deck)
  const resend = useResend(deck.id)
  const slides = slidesLabel({ count: deck.slide_count, max: deck.slide_max }, t)
  const library = `/taqdimotlar/${deck.id}`
  const free =
    'flex min-h-14 items-center gap-2.5 rounded-md border border-line bg-surface-raised px-3.5 text-body-strong text-ink hover:bg-surface-sunken disabled:cursor-not-allowed disabled:opacity-50 md:min-h-13 md:gap-3 md:border-0 md:px-4'

  return (
    <div className="mx-auto flex w-full max-w-280 flex-col gap-4 pb-40 md:mt-6 md:gap-8 md:pb-0">
      <div className="flex flex-col gap-2 px-1 md:px-0">
        <h1 className="text-h2 md:text-h1">{t('deck.readyTitle')}</h1>
        <Meta deck={deck} />
      </div>

      <div className="flex flex-col gap-4 md:flex-row md:items-start md:gap-6">
        <section
          aria-label={t('deck.preview')}
          className="flex min-w-0 flex-col gap-3 md:flex-[999_1_560px]"
        >
          <DeckThumb template={deck.template} className="aspect-video w-full rounded-lg" />
          <p className="flex items-center gap-2 px-1 md:hidden">
            <ReadyBadge>{slides}</ReadyBadge>
          </p>
        </section>

        <aside className="flex min-w-0 flex-col gap-4 md:flex-[1_1_300px]">
          {/* Telefonda pastki panel (M_Tayyor), kompyuterda karta (Tayyor). */}
          <div className="fixed inset-x-0 bottom-above-nav z-10 flex flex-col gap-1 border-t border-line bg-surface-raised px-4 pt-3 md:static md:gap-3 md:rounded-lg md:border md:p-6">
            <p className="hidden flex-wrap items-center gap-2 md:flex">
              <ReadyBadge>{t('deck.readyBadge', { slides })}</ReadyBadge>
              <Resend resend={resend} />
            </p>
            <div className="flex gap-2">
              {deck.has_file && (
                <Button
                  className="min-h-14 min-w-0 flex-1 md:min-h-13"
                  disabled={actions.downloading}
                  onClick={actions.download}
                >
                  <Download aria-hidden="true" size={20} />
                  {t('deck.download')}
                </Button>
              )}
              <Button
                variant="secondary"
                className="min-h-14 shrink-0 px-4 md:hidden"
                aria-label={actions.pdfReady ? t('library.downloadPdf') : undefined}
                disabled={actions.pdfDisabled}
                onClick={actions.onPdf}
              >
                {actions.pdfReady ? (
                  <FileDown aria-hidden="true" size={20} strokeWidth={1.75} />
                ) : (
                  <FileText aria-hidden="true" size={20} strokeWidth={1.75} />
                )}
                {t(actions.pdfMaking ? 'library.pdfMaking' : 'library.pdf')}
              </Button>
            </div>
            {actions.feedback}
            {resend.isError && (
              <p role="alert" className="text-caption text-danger">
                {errorMessage(resend.error, t)}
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
            <p className="flex min-h-11 flex-wrap items-center justify-center md:hidden">
              <Resend resend={resend} />
            </p>
          </div>

          <section
            aria-labelledby="free-changes"
            className="flex flex-col gap-2 md:gap-0 md:rounded-lg md:border md:border-line md:bg-surface-raised md:p-2"
          >
            <h2
              id="free-changes"
              className="px-1 text-caption text-ink-muted md:px-4 md:pt-3 md:pb-1"
            >
              {t('deck.freeGroup')}
            </h2>
            <div className="grid grid-cols-2 gap-2 md:flex md:flex-col md:gap-0">
              <Link to={`${library}/tahrir`} className={free}>
                <PencilLine aria-hidden="true" size={20} strokeWidth={1.75} className="shrink-0" />
                <span className="md:hidden">{t('library.edit')}</span>
                <span className="max-md:hidden">{t('deck.editText')}</span>
              </Link>
              <Link to={`${library}/dizayn`} className={free}>
                <Palette aria-hidden="true" size={20} strokeWidth={1.75} className="shrink-0" />
                <span className="md:hidden">{t('library.restyleShort')}</span>
                <span className="max-md:hidden">{t('deck.restyle')}</span>
              </Link>
              <button
                type="button"
                disabled={actions.pdfDisabled}
                onClick={actions.onPdf}
                className={`${free} max-md:hidden`}
              >
                {actions.pdfReady ? (
                  <FileDown aria-hidden="true" size={20} strokeWidth={1.75} className="shrink-0" />
                ) : (
                  <FileText aria-hidden="true" size={20} strokeWidth={1.75} className="shrink-0" />
                )}
                {t(
                  actions.pdfReady
                    ? 'library.downloadPdf'
                    : actions.pdfMaking
                      ? 'library.pdfMaking'
                      : 'deck.toPdf',
                )}
              </button>
            </div>
          </section>

          {isDefence(deck.purpose) && (
            <Link
              to={`${library}/savollar`}
              className="flex min-h-16 items-center gap-3 rounded-lg border border-line bg-surface-raised py-2.5 pr-3 pl-4 text-ink hover:bg-surface-sunken"
            >
              <span className="flex size-10 shrink-0 items-center justify-center rounded-sm bg-brand-soft text-brand">
                <MessagesSquare aria-hidden="true" size={20} strokeWidth={1.75} />
              </span>
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="text-body-strong">{t('library.questions')}</span>
                <span className="text-caption text-ink-muted">{t('deck.questionsHint')}</span>
              </span>
              <ChevronRight aria-hidden="true" size={18} className="shrink-0 text-ink-muted" />
            </Link>
          )}

          <DeckRating deckId={deck.id} />
        </aside>
      </div>
    </div>
  )
}

/** «Telegramʼga ham yuborildi · Qayta yuborish» (#308): yuborilgach — «Yana yuborildi». */
function Resend({ resend }: { resend: ReturnType<typeof useResend> }) {
  const t = useT()
  return (
    <span className="inline-flex flex-wrap items-center gap-x-1 text-caption text-ink-muted">
      {t('deck.sentToTelegram')} ·
      <button
        type="button"
        disabled={resend.isPending}
        onClick={() => resend.mutate(undefined)}
        className="min-h-11 rounded-sm px-1.5 text-caption text-brand-strong disabled:cursor-wait disabled:opacity-50"
      >
        <span aria-live="polite">{t(resend.isSuccess ? 'deck.resent' : 'deck.resend')}</span>
      </button>
    </span>
  )
}

function ReadyBadge({ children }: { children: ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-pill border border-line bg-surface-raised px-2.5 py-0.5 text-caption text-success">
      <Check aria-hidden="true" size={14} strokeWidth={2.5} />
      {children}
    </span>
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
