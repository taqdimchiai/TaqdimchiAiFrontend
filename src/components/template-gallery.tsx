import { Check } from 'lucide-react'
import { useState } from 'react'
import { errorMessage } from '@/api/errors'
import { useT, type MessageKey } from '@/i18n'
import { templateName, useGallery } from '@/lib/catalog'
import { SlideCarousel } from './slide-carousel'
import { Button } from './ui/button'

const CATEGORY_LABEL: Record<string, MessageKey> = {
  minimal: 'category.minimal',
  ilmiy: 'category.ilmiy',
  rasmiy: 'category.rasmiy',
  zamonaviy: 'category.zamonaviy',
  quvnoq: 'category.quvnoq',
  illustratsiya: 'category.illustratsiya',
}

/**
 * Telefondagi joylashuv; kompyuterda hammasi bir xil — ikki ustunli toʻr va katta koʻrinish.
 * - `grid` — kichik kartalar toʻri (oynalar ichida);
 * - `cards` — N_Dizayn: katta muqova kartalari, alohida koʻrinish yoʻq, "Tanlandi" belgisi;
 * - `strip` — N_QaytaChizish: katta koʻrinish va ostida gorizontal lenta.
 */
export type GalleryLayout = 'grid' | 'cards' | 'strip'

const LIST_CLASS: Record<GalleryLayout, string> = {
  grid: 'grid grid-cols-2 gap-3 sm:grid-cols-3',
  cards: 'flex flex-col gap-3',
  strip: '-mx-4 flex [scrollbar-width:none] gap-2.5 overflow-x-auto px-4 pb-1',
}

/**
 * D_Dizayn / N_Dizayn / N_QaytaChizish galereyasi: turkum yorliqlari, shablon kartalari va katta
 * koʻrinish. `value` — tanlangan shablon kaliti; `null` — hali tanlanmagan (birinchisi koʻrsatiladi).
 */
export function TemplateGallery({
  purpose,
  value,
  onPick,
  preview = true,
  previewNote,
  previewClass = '',
  pickerClass = '',
  layout = 'grid',
}: {
  /** Yoʻq — «erkin» janri galereyasi (backend standarti). */
  purpose?: string
  value: string | null
  onPick: (template: string) => void
  preview?: boolean
  previewNote?: string
  /** Ota grid ichida joylashtirish uchun (D_Dizayn: koʻrinish chapda, tanlov oʻngda). */
  previewClass?: string
  pickerClass?: string
  layout?: GalleryLayout
}) {
  const t = useT()
  const gallery = useGallery(purpose)
  const categories = gallery.data ?? []
  const owner = categories.find((it) => it.templates.some((tpl) => tpl.key === value))
  const [tab, setTab] = useState<string | null>(null)
  const current = categories.find((it) => it.key === tab) ?? owner ?? categories[0]
  const chosen =
    categories.flatMap((it) => it.templates).find((tpl) => tpl.key === value) ??
    current?.templates[0]

  if (gallery.isPending) {
    return (
      <div aria-busy="true" className="flex flex-col gap-3">
        {preview && <div className="aspect-video animate-pulse rounded-lg bg-surface-sunken" />}
        <div className="h-10 w-2/3 animate-pulse rounded-pill bg-surface-sunken" />
        <div className="grid grid-cols-2 gap-3">
          <div className="aspect-video animate-pulse rounded-md bg-surface-sunken" />
          <div className="aspect-video animate-pulse rounded-md bg-surface-sunken" />
        </div>
      </div>
    )
  }
  if (gallery.isError || !current) {
    return (
      <div role="alert" className="flex flex-col items-start gap-3">
        <p className="text-body text-ink">{errorMessage(gallery.error, t)}</p>
        <Button variant="secondary" onClick={() => void gallery.refetch()}>
          {t('action.retry')}
        </Button>
      </div>
    )
  }

  return (
    <>
      {preview && chosen && (
        <figure
          className={`flex-col gap-3 ${layout === 'cards' ? 'hidden md:flex' : 'flex'} ${previewClass}`}
        >
          {/* `key` — yangi shablon birinchi slayddan boshlanadi. */}
          <SlideCarousel key={chosen.key} pages={chosen.pages} name={templateName(chosen.key)} />
          {previewNote && (
            <figcaption className="px-1 text-caption text-ink-muted md:px-0">
              {previewNote}
            </figcaption>
          )}
        </figure>
      )}
      <div className={`flex min-w-0 flex-col gap-4 ${pickerClass}`}>
        <div
          role="tablist"
          aria-label={t('deck.categories')}
          className="-mx-4 flex [scrollbar-width:none] gap-2 overflow-x-auto px-4 md:mx-0 md:flex-wrap md:px-0"
        >
          {categories.map((category) => {
            const on = category.key === current.key
            return (
              <button
                key={category.key}
                type="button"
                role="tab"
                aria-selected={on}
                onClick={() => setTab(category.key)}
                className={`min-h-11 shrink-0 rounded-pill border px-4 text-caption ${
                  on
                    ? 'border-brand bg-brand-soft text-brand-strong dark:text-ink'
                    : 'border-line bg-surface-raised text-ink hover:bg-surface-sunken'
                }`}
              >
                {CATEGORY_LABEL[category.key] ? t(CATEGORY_LABEL[category.key]!) : category.key}
              </button>
            )
          })}
        </div>
        <div
          role="radiogroup"
          aria-label={t('deck.designTitle')}
          className={`${LIST_CLASS[layout]} md:mx-0 md:grid md:grid-cols-2 md:gap-3 md:overflow-visible md:px-0 md:pb-0`}
        >
          {current.templates.map((template) => {
            const on = template.key === value
            return (
              <button
                key={template.key}
                type="button"
                role="radio"
                aria-checked={on}
                onClick={() => onPick(template.key)}
                className={`flex flex-col gap-2 rounded-md border-2 bg-surface-raised p-1.5 pb-2.5 text-left ${
                  layout === 'strip' ? 'w-30 shrink-0 md:w-auto' : ''
                } ${on ? 'border-brand' : 'border-surface-sunken hover:border-line'}`}
              >
                <span className="relative block">
                  <img
                    src={template.picture}
                    alt=""
                    loading="lazy"
                    className="aspect-video w-full rounded-sm border border-line bg-surface-sunken object-cover"
                  />
                  {on && (
                    <span
                      className={`absolute top-2 right-2 size-6 items-center justify-center rounded-pill bg-brand text-on-brand ${
                        layout === 'cards' ? 'hidden md:flex' : 'flex'
                      }`}
                    >
                      <Check aria-hidden="true" size={14} strokeWidth={3} />
                    </span>
                  )}
                </span>
                <span className="flex items-center justify-between gap-2 px-1">
                  <span
                    className={`text-ink ${layout === 'cards' ? 'text-body-strong md:text-caption' : 'text-caption'}`}
                  >
                    {templateName(template.key)}
                  </span>
                  {on && layout === 'cards' && (
                    <span
                      aria-hidden="true"
                      className="inline-flex items-center gap-1 text-caption font-bold text-brand-strong md:hidden"
                    >
                      <Check aria-hidden="true" size={14} strokeWidth={2.5} />
                      {t('deck.chosen')}
                    </span>
                  )}
                </span>
              </button>
            )
          })}
        </div>
      </div>
    </>
  )
}
