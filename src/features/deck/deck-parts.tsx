import { ChevronLeft } from 'lucide-react'
import { Link } from 'react-router-dom'
import { FlowSteps, type FlowStep } from '@/components/flow-steps'

/**
 * Yaratish oqimi sarlavhasi: orqaga + 4 bosqich (Reja, D_Dizayn / N_Reja, N_Dizayn).
 * Telefonda orqaga — faqat ikonka, bosqichlar qolgan joyni egallaydi.
 */
export function FlowHeader({
  step,
  back,
}: {
  step: FlowStep
  back: { label: string } & ({ to: string } | { onClick: () => void })
}) {
  const backClass =
    'inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-sm text-body-strong text-brand-strong max-md:size-11 max-md:justify-center max-md:text-ink'
  const backContent = (
    <>
      <ChevronLeft aria-hidden="true" size={20} strokeWidth={2} />
      <span className="max-md:sr-only">{back.label}</span>
    </>
  )
  return (
    <header className="flex items-center gap-2 md:flex-wrap md:justify-between md:gap-4">
      {'to' in back ? (
        <Link to={back.to} className={backClass}>
          {backContent}
        </Link>
      ) : (
        <button type="button" onClick={back.onClick} className={backClass}>
          {backContent}
        </button>
      )}
      <FlowSteps step={step} className="flex-1 md:flex-none" />
    </header>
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
