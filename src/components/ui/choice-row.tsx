import type { ReactNode, Ref } from 'react'

/** Oynadagi tanlov qatori (W_Til): belgi, nom, izoh va oʻngda radio. `radiogroup` ichida turadi. */
export function ChoiceRow({
  on,
  onPick,
  icon,
  title,
  sub,
  ref,
}: {
  on: boolean
  onPick: () => void
  icon?: ReactNode
  title: string
  sub?: string
  ref?: Ref<HTMLButtonElement>
}) {
  return (
    <button
      ref={ref}
      type="button"
      role="radio"
      aria-checked={on}
      onClick={onPick}
      className={`flex min-h-16 w-full items-center gap-3 px-4 py-2 text-left text-ink focus-visible:-outline-offset-2 ${
        on ? 'bg-brand-soft' : 'bg-surface-raised hover:bg-surface-sunken'
      }`}
    >
      {icon}
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="text-body-strong">{title}</span>
        {sub && <span className="text-caption text-ink-muted">{sub}</span>}
      </span>
      <span
        aria-hidden="true"
        className={`flex size-6 shrink-0 items-center justify-center rounded-pill border-2 ${
          on ? 'border-brand' : 'border-ink-muted'
        }`}
      >
        {on && <span className="size-3 rounded-pill bg-brand" />}
      </span>
    </button>
  )
}
