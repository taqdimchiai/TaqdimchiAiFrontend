import { useState } from 'react'
import { errorMessage } from '@/api/errors'
import { useT, type MessageKey } from '@/i18n'
import { templateName, useGallery } from '@/lib/catalog'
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
 * D_Dizayn / N_Dizayn galereyasi: turkum yorliqlari, shablon kartalari va katta koʻrinish.
 * `value` — tanlangan shablon kaliti; `null` — hali tanlanmagan (birinchisi koʻrsatiladi).
 */
export function TemplateGallery({
  purpose,
  value,
  onPick,
  preview = true,
  previewNote,
  previewClass = '',
  pickerClass = '',
}: {
  purpose: string
  value: string | null
  onPick: (template: string) => void
  preview?: boolean
  previewNote?: string
  /** Ota grid ichida joylashtirish uchun (D_Dizayn: koʻrinish chapda, tanlov oʻngda). */
  previewClass?: string
  pickerClass?: string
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
        <figure className={`flex flex-col gap-3 ${previewClass}`}>
          <img
            src={chosen.picture}
            alt={templateName(chosen.key)}
            className="aspect-video w-full rounded-lg border border-line bg-surface-sunken object-cover"
          />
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
                className={`min-h-10 shrink-0 rounded-pill border px-4 text-caption ${
                  on
                    ? 'border-ink bg-ink text-surface'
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
          className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-2"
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
                  on ? 'border-brand' : 'border-surface-sunken hover:border-line'
                }`}
              >
                <img
                  src={template.picture}
                  alt=""
                  loading="lazy"
                  className="aspect-video w-full rounded-sm border border-line bg-surface-sunken object-cover"
                />
                <span className="px-1 text-caption text-ink">{templateName(template.key)}</span>
              </button>
            )
          })}
        </div>
      </div>
    </>
  )
}
