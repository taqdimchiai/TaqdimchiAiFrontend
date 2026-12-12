import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useRef, useState } from 'react'
import { useT } from '@/i18n'

// Slaydlar orasidagi `gap-2` (8px) — qaysi slayd koʻrinayotganini hisoblash uchun.
const GAP = 8

/**
 * Shablonning namuna taqdimoti slaydma-slayd. Telefonda suriladi (keyingi slayd chetda
 * koʻrinib turadi — "suring" degani shu), kompyuterda strelkalar bilan; ostida nuqtalar
 * va "2 / 6". Bitta rasm boʻlsa — oddiy rasm, boshqarishsiz.
 */
export function SlideCarousel({ pages, name }: { pages: string[]; name: string }) {
  const t = useT()
  const row = useRef<HTMLDivElement>(null)
  const [at, setAt] = useState(0)
  const many = pages.length > 1

  const onScroll = () => {
    const el = row.current
    const first = el?.firstElementChild as HTMLElement | null
    if (!el || !first) return
    // Oxirgi slayd chap chetga yetib bormaydi — oxiriga yetish uning oʻzi.
    const end = el.scrollLeft + el.clientWidth >= el.scrollWidth - 2
    setAt(end ? pages.length - 1 : Math.round(el.scrollLeft / (first.offsetWidth + GAP)))
  }

  const go = (step: number) => {
    const el = row.current
    const target = el?.children[at + step] as HTMLElement | undefined
    if (!el || !target) return
    el.scrollTo?.({ left: target.offsetLeft - el.offsetLeft, behavior: 'smooth' })
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="relative">
        <div
          ref={row}
          onScroll={onScroll}
          className="flex snap-x snap-mandatory [scrollbar-width:none] gap-2 overflow-x-auto rounded-lg"
        >
          {pages.map((src, index) => (
            <img
              key={src}
              src={src}
              alt={index === 0 ? name : `${name} · ${index + 1} / ${pages.length}`}
              loading={index === 0 ? 'eager' : 'lazy'}
              className={`aspect-video shrink-0 snap-start rounded-lg border border-line bg-surface-sunken object-cover ${
                many ? 'w-[88%] md:w-full' : 'w-full'
              }`}
            />
          ))}
        </div>
        {many && (
          <>
            <ArrowButton
              side="left"
              label={t('gallery.prev')}
              hidden={at === 0}
              onClick={() => go(-1)}
            />
            <ArrowButton
              side="right"
              label={t('gallery.next')}
              hidden={at === pages.length - 1}
              onClick={() => go(1)}
            />
          </>
        )}
      </div>
      {many && (
        <div className="flex items-center justify-center gap-3">
          <span aria-hidden="true" className="flex gap-1.5">
            {pages.map((src, index) => (
              <span
                key={src}
                className={`size-1.5 rounded-pill ${index === at ? 'bg-brand' : 'bg-line'}`}
              />
            ))}
          </span>
          <span className="text-caption text-ink-muted tabular-nums">
            {at + 1} / {pages.length}
          </span>
        </div>
      )}
    </div>
  )
}

function ArrowButton({
  side,
  label,
  hidden,
  onClick,
}: {
  side: 'left' | 'right'
  label: string
  hidden: boolean
  onClick: () => void
}) {
  const Icon = side === 'left' ? ChevronLeft : ChevronRight
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      disabled={hidden}
      className={`absolute top-1/2 hidden size-11 -translate-y-1/2 items-center justify-center rounded-pill border border-line bg-surface-raised text-ink shadow-card disabled:invisible md:flex ${
        side === 'left' ? 'left-3' : 'right-3'
      }`}
    >
      <Icon aria-hidden="true" size={20} strokeWidth={2} />
    </button>
  )
}
