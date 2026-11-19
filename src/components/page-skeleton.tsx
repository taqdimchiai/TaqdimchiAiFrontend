/**
 * Sahifa yuklanayotganda — spinner emas, skeleton (ui.md "Holatlar").
 * Ustma-ust slaydlar motivi: 22% / 50% / 100%.
 */
export function PageSkeleton({ label }: { label: string }) {
  return (
    <div role="status" aria-busy="true" className="mx-auto w-full max-w-3xl px-4 py-10">
      <span className="sr-only">{label}</span>
      <div aria-hidden="true" className="relative mb-8 h-24 w-36">
        <div className="absolute top-0 left-8 h-16 w-28 animate-pulse rounded-md bg-brand opacity-[0.22]" />
        <div className="absolute top-4 left-4 h-16 w-28 animate-pulse rounded-md bg-brand opacity-50" />
        <div className="absolute top-8 left-0 h-16 w-28 animate-pulse rounded-md bg-brand" />
      </div>
      <div aria-hidden="true" className="space-y-3">
        <div className="h-9 w-2/3 animate-pulse rounded-sm bg-surface-sunken" />
        <div className="h-5 w-full animate-pulse rounded-sm bg-surface-sunken" />
        <div className="h-5 w-5/6 animate-pulse rounded-sm bg-surface-sunken" />
      </div>
    </div>
  )
}
