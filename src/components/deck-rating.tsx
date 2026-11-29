import { Check } from 'lucide-react'
import { useState } from 'react'
import { errorMessage } from '@/api/errors'
import type { FeedbackReason, FeedbackView } from '@/api/types'
import { useT } from '@/i18n'
import {
  asksReasons,
  FEEDBACK_COMMENT_MAX,
  isFeedbackReason,
  reasonLabel,
  useFeedback,
  useFeedbackReasons,
  useSaveFeedback,
} from '@/lib/feedback'
import { Button } from './ui/button'
import { Sheet } from './ui/sheet'

const SCORES = [1, 2, 3, 4, 5] as const

const keptReasons = (view: FeedbackView | null | undefined): FeedbackReason[] =>
  (view?.reasons ?? []).filter(isFeedbackReason)

/**
 * "Taqdimot qanday chiqdi?" (Tayyor, M_Tayyor, N_Taqdimot): baho darhol saqlanadi;
 * 1–4 da W_Fikr oynasi nima yetmaganini soʻraydi. Bahoni keyin ham oʻzgartirish mumkin.
 */
export function DeckRating({ deckId }: { deckId: string }) {
  const t = useT()
  const feedback = useFeedback(deckId)
  const save = useSaveFeedback(deckId)
  const [asking, setAsking] = useState(false)
  const [sent, setSent] = useState(false)

  const current = feedback.data
  const score = current?.score ?? 0

  const pick = (next: number) => {
    save.mutate(
      {
        score: next,
        // Sabab va izoh yangi bahoda ham turadi; 5 sabab saqlamaydi.
        reasons: asksReasons(next) ? keptReasons(current) : [],
        comment: current?.comment ?? null,
      },
      {
        onSuccess: () => {
          if (!asksReasons(next)) return
          setSent(false)
          setAsking(true)
        },
      },
    )
  }

  return (
    <section
      aria-labelledby={`rating-${deckId}`}
      className="flex flex-col gap-3 rounded-lg border border-line bg-surface-raised p-4 md:p-5"
    >
      <h2 id={`rating-${deckId}`} className="text-body-strong">
        {t('feedback.question')}
      </h2>

      {feedback.isPending ? (
        <div aria-hidden="true" className="grid grid-cols-5 gap-2 md:flex">
          {SCORES.map((n) => (
            <span key={n} className="h-12 animate-pulse rounded-md bg-surface-sunken md:w-12" />
          ))}
        </div>
      ) : feedback.isError ? (
        <div role="alert" className="flex flex-wrap items-center gap-x-3 text-caption">
          <span className="text-danger">{errorMessage(feedback.error, t)}</span>
          <Button variant="ghost" className="px-3" onClick={() => void feedback.refetch()}>
            {t('action.retry')}
          </Button>
        </div>
      ) : (
        <div className="flex flex-col gap-2 md:self-start">
          <div
            role="radiogroup"
            aria-label={t('feedback.scoreLabel')}
            className="grid grid-cols-5 gap-2 md:flex"
          >
            {SCORES.map((n) => {
              const filled = n <= score
              return (
                <button
                  key={n}
                  type="button"
                  role="radio"
                  aria-checked={n === score}
                  aria-label={t('feedback.score', { score: n })}
                  disabled={save.isPending}
                  onClick={() => pick(n)}
                  className={`h-12 rounded-md border text-body-strong font-bold transition-colors disabled:cursor-wait md:w-12 ${
                    filled
                      ? 'border-brand bg-brand text-on-brand'
                      : 'border-line bg-surface-raised text-ink hover:bg-surface-sunken'
                  }`}
                >
                  {n}
                </button>
              )
            })}
          </div>
          <p aria-hidden="true" className="flex justify-between text-caption text-ink-muted">
            <span>{t('feedback.low')}</span>
            <span>{t('feedback.high')}</span>
          </p>
        </div>
      )}

      <div aria-live="polite" className="empty:hidden">
        {save.isError ? (
          <p role="alert" className="text-caption text-danger">
            {errorMessage(save.error, t)}
          </p>
        ) : score === 5 ? (
          <p className="text-caption text-ink-muted">{t('feedback.thanksShort')}</p>
        ) : null}
      </div>

      {asksReasons(score) && (
        <Button
          variant="secondary"
          className="min-h-11 border-0 bg-surface"
          onClick={() => {
            setSent(false)
            setAsking(true)
          }}
        >
          {t('feedback.tellUs')}
        </Button>
      )}

      <Sheet
        open={asking}
        onClose={() => setAsking(false)}
        title={
          sent
            ? t('feedback.thanksTitle')
            : t(score === 4 ? 'feedback.missing' : 'feedback.disliked')
        }
        description={sent ? undefined : t('feedback.pickMany')}
      >
        {sent ? (
          <Thanks onClose={() => setAsking(false)} />
        ) : (
          current && (
            <ReasonsForm
              deckId={deckId}
              current={current}
              onSent={() => setSent(true)}
              onSkip={() => setAsking(false)}
            />
          )
        )}
      </Sheet>
    </section>
  )
}

/** W_Fikr: sabablar (bir nechta) va ixtiyoriy izoh; bahoning oʻzi allaqachon saqlangan. */
function ReasonsForm({
  deckId,
  current,
  onSent,
  onSkip,
}: {
  deckId: string
  current: FeedbackView
  onSent: () => void
  onSkip: () => void
}) {
  const t = useT()
  const reasons = useFeedbackReasons()
  const save = useSaveFeedback(deckId)
  const [picked, setPicked] = useState<FeedbackReason[]>(() => keptReasons(current))
  const [comment, setComment] = useState(current.comment ?? '')
  const ready = picked.length > 0 || comment.trim() !== ''

  const toggle = (reason: FeedbackReason) =>
    setPicked((prev) =>
      prev.includes(reason) ? prev.filter((r) => r !== reason) : [...prev, reason],
    )

  const send = () =>
    save.mutate(
      { score: current.score, reasons: picked, comment: comment.trim() || null },
      { onSuccess: onSent },
    )

  return (
    <div className="flex flex-col gap-4 px-3">
      <span className="self-start rounded-pill bg-brand-soft px-2.5 py-0.5 text-caption font-bold text-brand-strong">
        {t('feedback.yourScore', { score: current.score })}
      </span>

      {reasons.isPending ? (
        <div aria-hidden="true" className="flex flex-wrap gap-2">
          {['w-24', 'w-32', 'w-28', 'w-20', 'w-30'].map((w) => (
            <span key={w} className={`h-11 animate-pulse rounded-pill bg-surface-sunken ${w}`} />
          ))}
        </div>
      ) : reasons.isError ? (
        <div role="alert" className="flex flex-wrap items-center gap-x-3 text-caption">
          <span className="text-danger">{errorMessage(reasons.error, t)}</span>
          <Button variant="ghost" className="px-3" onClick={() => void reasons.refetch()}>
            {t('action.retry')}
          </Button>
        </div>
      ) : (
        <div role="group" aria-label={t('feedback.reasons')} className="flex flex-wrap gap-2">
          {reasons.data.map((reason) => {
            const on = picked.includes(reason)
            return (
              <button
                key={reason}
                type="button"
                aria-pressed={on}
                onClick={() => toggle(reason)}
                className={`min-h-11 rounded-pill border px-4 text-body-strong transition-colors ${
                  on
                    ? 'border-brand bg-brand text-on-brand'
                    : 'border-line bg-surface-raised text-ink hover:bg-surface-sunken'
                }`}
              >
                {t(reasonLabel(reason))}
              </button>
            )
          })}
        </div>
      )}

      <label className="flex flex-col gap-1.5">
        <span className="px-1 text-caption text-ink-muted">{t('feedback.comment')}</span>
        <textarea
          rows={3}
          value={comment}
          maxLength={FEEDBACK_COMMENT_MAX}
          placeholder={t('feedback.commentExample')}
          onChange={(event) => setComment(event.target.value)}
          className="w-full resize-none rounded-md border border-line-strong bg-surface px-4 py-3 text-body text-ink placeholder:text-ink-muted"
        />
      </label>

      {save.isError && (
        <p role="alert" className="text-caption text-danger">
          {errorMessage(save.error, t)}
        </p>
      )}

      {/* Telefonda tagma-tag, kompyuterda (D_W_Fikr) oʻngda: "Oʻtkazib yuborish" · "Yuborish". */}
      <div className="flex flex-col gap-1 pb-2 md:flex-row md:justify-end md:gap-3">
        <Button
          className="min-h-14 md:min-h-13 md:px-6"
          disabled={!ready || save.isPending}
          onClick={send}
        >
          {t('feedback.send')}
        </Button>
        <Button
          variant="ghost"
          className="min-h-12 md:order-first md:min-h-13 md:border md:border-line md:bg-surface-raised md:text-ink md:hover:bg-surface-sunken"
          onClick={onSkip}
        >
          {t('feedback.skip')}
        </Button>
      </div>
    </div>
  )
}

function Thanks({ onClose }: { onClose: () => void }) {
  const t = useT()
  return (
    <div role="status" className="flex flex-col items-center gap-4 px-3 pb-2 text-center">
      <span className="flex size-16 items-center justify-center rounded-pill bg-brand-soft text-brand-strong">
        <Check aria-hidden="true" size={30} strokeWidth={2.25} />
      </span>
      <p className="text-body text-ink-muted">{t('feedback.thanksText')}</p>
      <Button className="min-h-14 self-stretch" onClick={onClose}>
        {t('action.close')}
      </Button>
    </div>
  )
}
