import {
  ChevronLeft,
  ChevronRight,
  Download,
  EllipsisVertical,
  Palette,
  PencilLine,
  Plus,
  Trash2,
} from 'lucide-react'
import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { errorMessage } from '@/api/errors'
import { SlidesMotif } from '@/components/slides-motif'
import { Button } from '@/components/ui/button'
import { useT } from '@/i18n'
import { DeckActionsSheet, DeckThumb, HandEditedBadge } from './deck-actions'
import { isPdf, useDeckActions, useDeckMeta } from './use-deck-actions'
import { useLibrary, type LibraryDeck } from './use-library'

/** URL dagi `?sahifa=` — odam uchun 1 dan; backendga 0 dan ketadi. */
const PAGE_PARAM = 'sahifa'

/** Kutubxona (kompyuter) / M_Taqdimotlar (telefon): `GET /library?page=`. */
export function LibraryPage() {
  const t = useT()
  const [params, setParams] = useSearchParams()
  const asked = Math.max(Number.parseInt(params.get(PAGE_PARAM) ?? '1', 10) || 1, 1)
  const library = useLibrary(asked - 1)

  const goTo = (page: number) => {
    setParams(page > 0 ? { [PAGE_PARAM]: String(page + 1) } : {})
    window.scrollTo({ top: 0 })
  }

  const empty = library.data?.total === 0

  return (
    <div className="mx-auto flex w-full max-w-280 flex-col gap-4 md:gap-7">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-2 px-1 md:px-0">
          <h1 className="text-h2 md:text-h1">
            <span className="md:hidden">{t('library.titleShort')}</span>
            <span className="hidden md:inline">{t('library.title')}</span>
          </h1>
          <p className="hidden text-body text-ink-muted md:block">{t('library.lead')}</p>
        </div>
        {!empty && (
          <Link
            to="/"
            className="hidden min-h-12 items-center gap-2 rounded-md bg-brand px-5 text-body-strong text-on-brand hover:bg-brand-strong md:inline-flex"
          >
            <Plus aria-hidden="true" size={18} strokeWidth={2} />
            {t('deck.newDeck')}
          </Link>
        )}
      </header>

      {library.isPending ? (
        <ListSkeleton label={t('screen.library')} />
      ) : library.isError ? (
        <div role="alert" className="flex flex-col items-center gap-4 py-16 text-center">
          <p className="text-body text-ink">{errorMessage(library.error, t)}</p>
          <Button onClick={() => void library.refetch()}>{t('action.retry')}</Button>
        </div>
      ) : empty ? (
        <EmptyLibrary />
      ) : (
        <>
          <ul
            aria-busy={library.isPlaceholderData}
            className={`flex flex-col gap-2 md:grid md:grid-cols-[repeat(auto-fill,minmax(300px,1fr))] md:gap-4 ${
              library.isPlaceholderData ? 'opacity-60' : ''
            }`}
          >
            {library.data.decks.map((deck) => (
              <DeckItem key={deck.id} deck={deck} />
            ))}
          </ul>
          <Pager page={library.data.page} pages={library.data.pages} onPick={goTo} />
        </>
      )}
    </div>
  )
}

/** Bitta qator (telefon) va bitta karta (kompyuter) — amallar mantiqi bitta. */
function DeckItem({ deck }: { deck: LibraryDeck }) {
  const t = useT()
  const meta = useDeckMeta()
  const actions = useDeckActions(deck)
  const [menu, setMenu] = useState(false)
  const href = `/taqdimotlar/${deck.id}`
  const iconButton =
    'flex size-11 shrink-0 items-center justify-center rounded-md border border-line bg-surface-raised hover:bg-surface-sunken'

  return (
    <li className="min-w-0">
      {/* M_Taqdimotlar: miniatyura, mavzu, qisqa maʼlumot, "⋯". */}
      <div className="flex items-center gap-3 rounded-lg border border-line bg-surface-raised py-2.5 pr-1 pl-2.5 md:hidden">
        <Link to={href} className="flex min-w-0 flex-1 items-center gap-3 text-ink">
          <DeckThumb template={deck.template} className="h-11.25 w-20 shrink-0 rounded-sm" />
          <span className="flex min-w-0 flex-col gap-0.5">
            <span className="truncate text-body-strong">{deck.topic}</span>
            <span className="truncate text-caption text-ink-muted">{meta.short(deck)}</span>
          </span>
        </Link>
        <button
          type="button"
          aria-label={t('library.actions')}
          onClick={() => setMenu(true)}
          className="flex size-11 shrink-0 items-center justify-center rounded-pill text-ink-muted hover:bg-surface-sunken"
        >
          <EllipsisVertical aria-hidden="true" size={20} />
        </button>
      </div>

      {/* Kutubxona: katta miniatyura, maʼlumot, toʻrt amal. */}
      <article className="hidden h-full flex-col gap-3.5 rounded-lg border border-line bg-surface-raised p-3 pb-4 md:flex">
        <Link to={href} aria-label={deck.topic} className="relative block">
          <DeckThumb template={deck.template} className="aspect-video w-full rounded-md" />
        </Link>
        <div className="flex flex-1 flex-col gap-1.5 px-1.5">
          <h2 className="text-body-strong font-bold">
            <Link to={href} className="text-ink hover:text-brand-strong">
              {deck.topic}
            </Link>
          </h2>
          <span className="text-caption text-ink-muted">{meta.full(deck)}</span>
          {deck.hand_edited && <HandEditedBadge />}
        </div>
        <div className="flex gap-2 px-1.5">
          <button
            type="button"
            disabled={actions.downloading}
            onClick={actions.download}
            className="flex min-h-11 flex-1 items-center justify-center gap-2 rounded-md bg-brand-soft text-caption text-brand-strong hover:bg-brand-soft/70 disabled:opacity-50"
          >
            <Download aria-hidden="true" size={18} strokeWidth={2} />
            {isPdf(deck) ? t('library.downloadPdf') : t('library.download')}
          </button>
          <Link
            to={`${href}/tahrir`}
            aria-label={t('library.edit')}
            title={t('library.edit')}
            className={`${iconButton} text-ink`}
          >
            <PencilLine aria-hidden="true" size={18} strokeWidth={1.75} />
          </Link>
          <Link
            to={`${href}/dizayn`}
            aria-label={t('library.restyle')}
            title={t('library.restyle')}
            className={`${iconButton} text-ink`}
          >
            <Palette aria-hidden="true" size={18} strokeWidth={1.75} />
          </Link>
          <button
            type="button"
            aria-label={t('library.remove')}
            title={t('library.remove')}
            onClick={actions.askRemove}
            className={`${iconButton} text-danger`}
          >
            <Trash2 aria-hidden="true" size={18} strokeWidth={1.75} />
          </button>
        </div>
        {actions.feedback && <div className="px-1.5">{actions.feedback}</div>}
      </article>

      <DeckActionsSheet deck={deck} actions={actions} open={menu} onClose={() => setMenu(false)} />
      {actions.removeSheet}
    </li>
  )
}

/** Sahifalar: 7 tagacha — raqamlar, koʻp boʻlsa — oldingi / `3 / 12` / keyingi. */
function Pager({
  page,
  pages,
  onPick,
}: {
  page: number
  pages: number
  onPick: (page: number) => void
}) {
  const t = useT()
  if (pages <= 1) return null
  const box = 'flex size-11 items-center justify-center rounded-md border text-body-strong'
  const idle = 'border-line bg-surface-raised text-ink hover:bg-surface-sunken disabled:opacity-40'

  return (
    <nav aria-label={t('library.pages')} className="flex items-center justify-center gap-2">
      {pages <= 7 ? (
        Array.from({ length: pages }, (_, index) => (
          <button
            key={index}
            type="button"
            aria-current={index === page ? 'page' : undefined}
            onClick={() => onPick(index)}
            className={`${box} ${index === page ? 'border-ink bg-ink text-surface' : idle}`}
          >
            {index + 1}
          </button>
        ))
      ) : (
        <>
          <button
            type="button"
            aria-label={t('library.prev')}
            disabled={page === 0}
            onClick={() => onPick(page - 1)}
            className={`${box} ${idle}`}
          >
            <ChevronLeft aria-hidden="true" size={20} />
          </button>
          <span className="min-w-16 text-center text-body-strong">
            {t('library.pageOf', { page: page + 1, pages })}
          </span>
          <button
            type="button"
            aria-label={t('library.next')}
            disabled={page >= pages - 1}
            onClick={() => onPick(page + 1)}
            className={`${box} ${idle}`}
          >
            <ChevronRight aria-hidden="true" size={20} />
          </button>
        </>
      )}
    </nav>
  )
}

/** M_Taqdimotlar (boʻsh): motiv, matn va yagona primary — yaratish. */
function EmptyLibrary() {
  const t = useT()
  return (
    <div className="flex min-h-[60dvh] flex-col items-center justify-center gap-4 px-4 text-center">
      <SlidesMotif className="h-24 w-auto" />
      <h2 className="text-h3">{t('library.emptyTitle')}</h2>
      <p className="max-w-90 text-body text-ink-muted">{t('library.emptyText')}</p>
      <Link
        to="/"
        className="flex min-h-13 items-center justify-center rounded-md bg-brand px-7 text-body-strong text-on-brand hover:bg-brand-strong"
      >
        {t('library.emptyAction')}
      </Link>
    </div>
  )
}

function ListSkeleton({ label }: { label: string }) {
  return (
    <div role="status" aria-busy="true">
      <span className="sr-only">{label}</span>
      <div
        aria-hidden="true"
        className="flex flex-col gap-2 md:grid md:grid-cols-[repeat(auto-fill,minmax(300px,1fr))] md:gap-4"
      >
        {Array.from({ length: 6 }, (_, index) => (
          <div
            key={index}
            className="flex items-center gap-3 rounded-lg border border-line bg-surface-raised p-2.5 md:flex-col md:items-stretch md:p-3"
          >
            <div className="h-11.25 w-20 shrink-0 animate-pulse rounded-sm bg-surface-sunken md:aspect-video md:h-auto md:w-full md:rounded-md" />
            <div className="flex flex-1 flex-col gap-2">
              <div className="h-4 w-3/4 animate-pulse rounded-sm bg-surface-sunken" />
              <div className="h-3 w-1/2 animate-pulse rounded-sm bg-surface-sunken" />
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
