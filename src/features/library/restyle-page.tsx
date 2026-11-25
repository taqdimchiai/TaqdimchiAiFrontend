import { X } from 'lucide-react'
import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { errorMessage } from '@/api/errors'
import { PageSkeleton } from '@/components/page-skeleton'
import { TemplateGallery } from '@/components/template-gallery'
import { Button } from '@/components/ui/button'
import { useT } from '@/i18n'
import { useOpenVariant } from './use-deck-actions'
import { DeckMissing } from './library-deck-page'
import { useLibraryDeck, useRestyle, type LibraryDeck } from './use-library'

/** `/taqdimotlar/:id/dizayn` — N_QaytaChizish / D_Dizayn (qayta chizish rejimi). */
export function RestylePage() {
  const { id = '' } = useParams()
  const t = useT()
  const { query, deck } = useLibraryDeck(id)

  if (query.isPending) return <PageSkeleton label={t('restyle.title')} />
  if (query.isError || !deck) {
    return <DeckMissing error={query.error} onRetry={() => void query.refetch()} />
  }
  return <Restyle deck={deck} />
}

function Restyle({ deck }: { deck: LibraryDeck }) {
  const t = useT()
  const restyle = useRestyle(deck.id)
  const openVariant = useOpenVariant()
  const [template, setTemplate] = useState(deck.template)
  const [same, setSame] = useState(false)
  const unchanged = template === deck.template

  const make = () => {
    setSame(false)
    restyle.mutate(template, {
      onSuccess: (queued) => {
        if (!openVariant(queued)) setSame(true)
      },
    })
  }

  return (
    <div className="mx-auto flex w-full max-w-300 flex-col gap-4 pb-44 md:gap-7 md:pb-0">
      <header className="flex items-center">
        <Link
          to={`/taqdimotlar/${deck.id}`}
          aria-label={t('action.close')}
          className="flex size-12 items-center justify-center rounded-pill text-ink hover:bg-surface-sunken"
        >
          <X aria-hidden="true" size={22} strokeWidth={2} />
        </Link>
      </header>

      {/* Kompyuterda ikki ustun (D_Dizayn): chapda katta koʻrinish, oʻngda tanlov va tugma. */}
      <div className="flex flex-col gap-4 md:grid md:grid-cols-[minmax(0,1fr)_minmax(0,380px)] md:items-start md:gap-x-8 md:gap-y-5">
        <div className="flex flex-col gap-1 px-1 md:col-start-1 md:row-start-1 md:px-0">
          <h1 className="text-h2 md:text-h1">{t('restyle.title')}</h1>
          <p className="text-caption text-ink-muted md:text-body">{t('restyle.lead')}</p>
        </div>
        <TemplateGallery
          purpose={deck.purpose}
          value={template}
          onPick={(key) => {
            setSame(false)
            setTemplate(key)
          }}
          layout="strip"
          previewClass="md:col-start-1 md:row-span-3 md:row-start-2"
          pickerClass="md:col-start-2 md:row-start-1 md:row-span-2"
        />

        <div className="fixed inset-x-0 bottom-above-nav z-10 flex flex-col gap-2 border-t border-line bg-surface-raised px-4 pt-3 pb-3 md:static md:col-start-2 md:row-start-3 md:rounded-lg md:border md:p-5">
          {restyle.isError && (
            <p role="alert" className="text-caption text-danger">
              {errorMessage(restyle.error, t)}
            </p>
          )}
          {same && (
            <p role="status" className="text-caption text-ink-muted">
              {t('restyle.same')}
            </p>
          )}
          <Button
            className="min-h-14 justify-between px-5 md:min-h-13"
            disabled={unchanged || restyle.isPending}
            onClick={make}
          >
            <span>{t('restyle.make')}</span>
            <span>{t('library.free')}</span>
          </Button>
          <p className="text-center text-caption text-ink-muted">{t('restyle.note')}</p>
        </div>
      </div>
    </div>
  )
}
