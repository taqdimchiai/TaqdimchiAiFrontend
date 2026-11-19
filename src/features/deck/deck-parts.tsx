import { ChevronLeft } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { Sheet } from '@/components/ui/sheet'
import { useT, type MessageKey } from '@/i18n'

const STEPS: readonly MessageKey[] = ['deck.stepTopic', 'deck.stepPlan', 'deck.stepDesign']

/**
 * Yaratish oqimi sarlavhasi: orqaga + 3 qadam. Kompyuterda yorliqlar,
 * telefonda chiziqchalar (N_Reja / N_Dizayn).
 */
export function FlowHeader({
  step,
  back,
}: {
  step: 2 | 3
  back: { label: string } & ({ to: string } | { onClick: () => void })
}) {
  const t = useT()
  const backClass =
    'inline-flex min-h-11 items-center gap-1.5 rounded-sm text-body-strong text-brand-strong'
  const backContent = (
    <>
      <ChevronLeft aria-hidden="true" size={20} strokeWidth={2} />
      <span className="max-md:sr-only">{back.label}</span>
    </>
  )
  return (
    <header className="flex items-center justify-between gap-4">
      {'to' in back ? (
        <Link to={back.to} className={`${backClass} max-md:size-12 max-md:justify-center`}>
          {backContent}
        </Link>
      ) : (
        <button
          type="button"
          onClick={back.onClick}
          className={`${backClass} max-md:size-12 max-md:justify-center`}
        >
          {backContent}
        </button>
      )}
      <ol aria-label={t('deck.steps')} className="hidden gap-2 text-caption md:flex">
        {STEPS.map((key, index) => {
          const n = index + 1
          return (
            <li
              key={key}
              aria-current={n === step ? 'step' : undefined}
              className={`rounded-pill px-3 py-1.5 ${
                n === step
                  ? 'bg-brand text-on-brand'
                  : n < step
                    ? 'bg-brand-soft text-brand-strong'
                    : 'bg-surface-sunken text-ink-muted'
              }`}
            >
              {t(key)}
            </li>
          )
        })}
      </ol>
      <div
        role="img"
        aria-label={t('deck.stepOf', { step })}
        className="flex flex-1 gap-1.5 pr-12 md:hidden"
      >
        {[1, 2, 3].map((n) => (
          <span
            key={n}
            className={`h-1 flex-1 rounded-pill ${n <= step ? 'bg-brand' : 'bg-line'}`}
          />
        ))}
      </div>
    </header>
  )
}

/** Qaytarib boʻlmaydigan amaldan oldin soʻrash (security.md "Yozuv amallari"). */
export function ConfirmSheet({
  open,
  onClose,
  title,
  text,
  confirm,
  pending,
  onConfirm,
  error,
}: {
  open: boolean
  onClose: () => void
  title: string
  text: string
  confirm: string
  pending: boolean
  onConfirm: () => void
  error?: ReactNode
}) {
  const t = useT()
  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={title}
      footer={
        <div className="flex flex-col gap-2">
          {error}
          <Button
            variant="secondary"
            className="min-h-13 text-danger"
            disabled={pending}
            onClick={onConfirm}
          >
            {confirm}
          </Button>
          <Button className="min-h-13" onClick={onClose}>
            {t('deck.keep')}
          </Button>
        </div>
      }
    >
      <p className="px-3 text-body text-ink-muted">{text}</p>
    </Sheet>
  )
}

/** Uchqun belgisi — "jarayon ketmoqda" (ui.md: spark faqat kichik belgi). */
export function Spark({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={`size-3.5 fill-spark ${className}`}>
      <path d="M12 2c.6 5 3 7.4 8 8-5 .6-7.4 3-8 8-.6-5-3-7.4-8-8 5-.6 7.4-3 8-8z" />
    </svg>
  )
}
