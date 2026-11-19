/**
 * Brendning takroriy motivi: ustma-ust slaydlar (22% / 50% / 100%) va AI uchquni.
 * Bezak — `aria-hidden`; oʻlchamni `className` beradi.
 */
export function SlidesMotif({ className, spark = false }: { className?: string; spark?: boolean }) {
  return (
    <svg viewBox="0 0 340 170" aria-hidden="true" className={className}>
      <rect x="80" y="0" width="200" height="114" rx="24" className="fill-brand" opacity="0.22" />
      <rect x="52" y="28" width="200" height="114" rx="24" className="fill-brand" opacity="0.5" />
      <rect x="24" y="56" width="200" height="114" rx="24" className="fill-brand" />
      <path
        d="M124 88c1.6 13 7.6 19 20.6 20.6-13 1.6-19 7.6-20.6 20.6-1.6-13-7.6-19-20.6-20.6 13-1.6 19-7.6 20.6-20.6z"
        className="fill-on-brand"
      />
      {spark && (
        <path
          d="M300 40c1 8 5 12 13 13-8 1-12 5-13 13-1-8-5-12-13-13 8-1 12-5 13-13z"
          className="fill-spark"
        />
      )}
    </svg>
  )
}
