import { Check } from 'lucide-react'
import { useT, type MessageKey } from '@/i18n'

export type FlowStep = 1 | 2 | 3 | 4

const STEPS: readonly MessageKey[] = [
  'flow.stepQuestions',
  'flow.stepPlan',
  'flow.stepDesign',
  'flow.stepReady',
]

/**
 * Yaratish oqimining 4 bosqichi (Savollar · Reja · Dizayn · Tayyor).
 * Kompyuterda raqamli pillʼlar, oʻtilganlari ✓ bilan; telefonda chiziq + yorliq
 * (N_Reja / N_Dizayn / M_Tayyor). Ikkalasi bitta roʻyxat — faqat koʻrinishi farq qiladi.
 */
export function FlowSteps({ step, className = '' }: { step: FlowStep; className?: string }) {
  const t = useT()
  return (
    <ol
      aria-label={t('flow.steps')}
      className={`flex min-w-0 gap-1.5 md:flex-wrap md:gap-2 ${className}`}
    >
      {STEPS.map((key, index) => {
        const n = index + 1
        const state = n === step ? 'current' : n < step ? 'past' : 'next'
        return (
          <li
            key={key}
            aria-current={state === 'current' ? 'step' : undefined}
            className={`flex min-w-0 flex-1 flex-col gap-1.5 text-caption md:h-8 md:flex-none md:flex-row md:items-center md:rounded-pill md:px-3 ${
              state === 'current'
                ? 'font-bold text-ink md:bg-brand md:text-on-brand'
                : state === 'past'
                  ? 'text-ink-muted md:bg-brand-soft md:text-brand-strong'
                  : 'text-ink-muted md:bg-surface-sunken'
            }`}
          >
            <span
              aria-hidden="true"
              className={`block h-1 rounded-pill md:hidden ${state === 'next' ? 'bg-line' : 'bg-brand'}`}
            />
            {state === 'past' && (
              <Check
                aria-hidden="true"
                size={14}
                strokeWidth={2.5}
                className="hidden shrink-0 md:block"
              />
            )}
            <span className="truncate">
              <span className="max-md:hidden">{t('flow.stepNumber', { n })} </span>
              {t(key)}
            </span>
          </li>
        )
      })}
    </ol>
  )
}
