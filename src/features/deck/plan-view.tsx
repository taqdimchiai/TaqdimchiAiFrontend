import { ArrowRight } from 'lucide-react'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { errorMessage } from '@/api/errors'
import type { WebGeneration } from '@/api/types'
import { ConfirmSheet } from '@/components/confirm-sheet'
import { Button } from '@/components/ui/button'
import { useT } from '@/i18n'
import { purposeLabel, slidesLabel, stepText } from '@/lib/labels'
import { FlowHeader, Spark } from './deck-parts'
import { useCancel } from './use-deck'

/**
 * Reja va N_Reja: yozilayotganda (`planning`) — jonli sarlavhalar, "Reja yozilmoqda…" (oʻchiq);
 * tayyor (`outline_ready`) — `skeleton` va "Dizayn tanlash".
 * Rejani tahrirlash (sarlavha, tartib, oʻchirish, qoʻshish) dizaynda bor, lekin `WebApprove`
 * tahrirlangan rejani qabul qilmaydi (🔵 #305) — shu sababli roʻyxat hozircha faqat oʻqiladi.
 */
export function PlanView({
  deck,
  writing,
  onDesign,
}: {
  deck: WebGeneration
  writing: boolean
  onDesign: () => void
}) {
  const t = useT()
  const navigate = useNavigate()
  const cancel = useCancel(deck.id)
  const [asking, setAsking] = useState(false)

  const titles = writing
    ? (deck.progress?.titles ?? [])
    : (deck.skeleton?.slides.map((slide) => slide.title) ?? [])

  return (
    <div className="mx-auto flex w-full max-w-270 flex-col gap-4 pb-40 md:gap-7 md:pb-0">
      <FlowHeader step={2} back={{ label: t('deck.back'), to: '/' }} />

      <div className="flex flex-col gap-6 md:flex-row md:items-start">
        <section
          aria-labelledby="plan-title"
          className="flex min-w-0 flex-1 flex-col gap-3 md:gap-4"
        >
          <div className="flex flex-col gap-1.5 px-1 md:px-0">
            <h1 id="plan-title" className="text-h2 md:text-h1">
              <span className="md:hidden">{t('deck.planTitle')}</span>
              <span className="max-md:sr-only">{deck.topic}</span>
            </h1>
            {writing ? (
              <p
                role="status"
                className="inline-flex items-center gap-2 text-body-strong text-brand-strong"
              >
                <Spark />
                {stepText(deck.progress?.step, t)}…
              </p>
            ) : (
              <p className="text-body text-ink-muted">
                <span className="max-md:hidden">{purposeLabel(deck.purpose, t)} · </span>
                {slidesLabel({ count: deck.slide_count, max: deck.slide_max }, t)}
              </p>
            )}
          </div>

          <ol
            aria-busy={writing}
            className="overflow-hidden rounded-lg border border-line bg-surface-raised"
          >
            {titles.map((title, index) => (
              <li
                key={`${index}-${title}`}
                className="flex min-h-11 items-center gap-3 border-t border-surface-sunken px-3.5 py-2 first:border-t-0 md:min-h-13 md:gap-4 md:px-5"
              >
                <span className="w-6 shrink-0 text-right text-caption font-bold text-brand-strong md:w-7">
                  {index + 1}
                </span>
                <span className="text-body">{title}</span>
              </li>
            ))}
            {writing && (
              <li
                aria-hidden="true"
                className="flex min-h-11 items-center gap-3 border-t border-surface-sunken px-3.5 first:border-t-0 md:min-h-13 md:gap-4 md:px-5"
              >
                <span className="w-6 shrink-0 md:w-7" />
                <span className="h-2.5 w-1/2 animate-pulse rounded-pill bg-surface-sunken" />
              </li>
            )}
          </ol>
        </section>

        <aside className="fixed inset-x-0 bottom-above-nav z-10 flex flex-col gap-1 border-t border-line bg-surface px-4 pt-3 pb-3 md:static md:w-80 md:shrink-0 md:gap-3.5 md:rounded-lg md:border md:border-line md:bg-surface-raised md:p-6">
          <h2 className="hidden text-h3 md:block">{t('deck.planReadyTitle')}</h2>
          <p className="hidden text-body text-ink-muted md:block">{t('deck.planReadyText')}</p>
          {writing ? (
            // Dizayndagidek: yozilayotganda tugma kulrang, oʻz matni bilan (xira emas).
            <Button
              disabled
              className="min-h-14 bg-surface-sunken text-ink-muted hover:bg-surface-sunken disabled:opacity-100 md:min-h-13"
            >
              {t('deck.planWriting')}
            </Button>
          ) : (
            <Button className="min-h-14 md:min-h-13" onClick={onDesign}>
              {t('deck.chooseDesign')}
              <ArrowRight aria-hidden="true" size={18} strokeWidth={2} className="md:hidden" />
            </Button>
          )}
          <Button variant="ghost" className="text-ink-muted" onClick={() => setAsking(true)}>
            <span className="md:hidden">{t('deck.cancelNoCharge')}</span>
            <span className="max-md:hidden">{t('deck.cancelFree')}</span>
          </Button>
        </aside>
      </div>

      <ConfirmSheet
        open={asking}
        onClose={() => setAsking(false)}
        title={t('deck.cancelTitle')}
        text={t('deck.cancelText')}
        confirm={t('deck.cancelConfirm')}
        pending={cancel.isPending}
        onConfirm={() =>
          cancel.mutate(undefined, {
            onSuccess: () => {
              setAsking(false)
              navigate('/')
            },
          })
        }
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
