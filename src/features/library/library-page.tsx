import {
  ChevronLeft,
  ChevronRight,
  Download,
  EllipsisVertical,
  FileDown,
  Palette,
  PencilLine,
  Plus,
  Search,
  Sparkle,
  Trash2,
} from 'lucide-react'
import { useEffect, useId, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { errorMessage } from '@/api/errors'
import type { WebDeckInProgress } from '@/api/types'
import { SlidesMotif } from '@/components/slides-motif'
import { Button } from '@/components/ui/button'
import { useT } from '@/i18n'
import { usePurposes } from '@/lib/catalog'
import { progressText } from '@/lib/labels'
import { useMe } from '@/lib/me'
import { DeckActionsSheet, DeckThumb, HandEditedBadge } from './deck-actions'
import { genreChips, genreLabel, purposesOf } from './filters'
import { isPdf, useDeckActions, useDeckMeta } from './use-deck-actions'
import { useLibrary, type LibraryDeck } from './use-library'

/** URL dagi `?sahifa=` — odam uchun 1 dan; backendga 0 dan ketadi. */
const PAGE_PARAM = 'sahifa'
const SEARCH_PARAM = 'q'
const GENRE_PARAM = 'janr'
/** Har harfda soʻrov ketmasin — yozib boʻlguncha kutiladi. */
const SEARCH_DELAY_MS = 300
/** `GET /library` dagi `q` chegarasi (`max_length=200`). */
const SEARCH_MAX = 200

/** Kutubxona (kompyuter) / M_Taqdimotlar (telefon): `GET /library?page=&q=&purpose=`. */
export function LibraryPage() {
  const t = useT()
  const [params, setParams] = useSearchParams()
  const asked = Math.max(Number.parseInt(params.get(PAGE_PARAM) ?? '1', 10) || 1, 1)
  const search = (params.get(SEARCH_PARAM) ?? '').trim()
  const genre = params.get(GENRE_PARAM)
  const purposes = purposesOf(genre)
  const library = useLibrary({
    page: asked - 1,
    q: search || undefined,
    purposes: purposes ?? undefined,
  })

  const filtered = search !== '' || purposes !== null

  /** Filtr oʻzgarsa — birinchi sahifa; tarixga yozilmaydi (har harf orqaga tugmasini toʻldirmasin). */
  const setFilter = (key: string, value: string | null) =>
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev)
        if (value) next.set(key, value)
        else next.delete(key)
        next.delete(PAGE_PARAM)
        return next
      },
      { replace: true },
    )

  const goTo = (page: number) => {
    setParams((prev) => {
      const next = new URLSearchParams(prev)
      if (page > 0) next.set(PAGE_PARAM, String(page + 1))
      else next.delete(PAGE_PARAM)
      return next
    })
    window.scrollTo({ top: 0 })
  }

  // Umuman taqdimot yoʻq (filtrsiz) — M_Taqdimotlar boʻsh holati, qidiruvsiz.
  const empty = !filtered && library.data?.total === 0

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

      {library.data && !empty && (
        <div className="flex flex-col gap-3 md:flex-row md:flex-wrap md:items-center">
          <SearchField value={search} onSearch={(text) => setFilter(SEARCH_PARAM, text || null)} />
          <GenreChips
            active={purposes ? genre : null}
            total={filtered ? null : library.data.total}
            onPick={(next) => setFilter(GENRE_PARAM, next)}
          />
        </div>
      )}

      {library.data?.in_progress.map((deck) => (
        <InProgressBanner key={deck.id} deck={deck} />
      ))}

      {library.isPending ? (
        <ListSkeleton label={t('screen.library')} />
      ) : library.isError ? (
        <div role="alert" className="flex flex-col items-center gap-4 py-16 text-center">
          <p className="text-body text-ink">{errorMessage(library.error, t)}</p>
          <Button onClick={() => void library.refetch()}>{t('action.retry')}</Button>
        </div>
      ) : empty ? (
        <EmptyLibrary />
      ) : library.data.total === 0 ? (
        <NothingFound onClear={() => setParams({}, { replace: true })} />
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

/** Qidiruv: yozish tugagach (300 ms) yoki Enter bilan URL ga yoziladi. */
function SearchField({ value, onSearch }: { value: string; onSearch: (text: string) => void }) {
  const t = useT()
  const id = useId()
  const [text, setText] = useState(value)
  // URL tashqaridan oʻzgarsa (orqaga, "Filtrni tozalash") — maydon ham.
  const [shown, setShown] = useState(value)
  if (value !== shown) {
    setShown(value)
    setText(value)
  }
  const timer = useRef<number | undefined>(undefined)
  useEffect(() => () => window.clearTimeout(timer.current), [])

  const send = (next: string) => {
    window.clearTimeout(timer.current)
    if (next.trim() !== value) onSearch(next.trim())
  }

  return (
    <form
      role="search"
      className="relative md:min-w-70 md:flex-1"
      onSubmit={(event) => {
        event.preventDefault()
        send(text)
      }}
    >
      <label htmlFor={id} className="sr-only">
        {t('library.search')}
      </label>
      <Search
        aria-hidden="true"
        size={18}
        strokeWidth={1.75}
        className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-ink-muted"
      />
      <input
        id={id}
        type="search"
        value={text}
        maxLength={SEARCH_MAX}
        placeholder={t('library.searchPlaceholder')}
        onChange={(event) => {
          const next = event.target.value
          setText(next)
          window.clearTimeout(timer.current)
          timer.current = window.setTimeout(() => send(next), SEARCH_DELAY_MS)
        }}
        className="min-h-12 w-full rounded-md border border-line-strong bg-surface-raised pr-4 pl-11 text-body text-ink placeholder:text-ink-muted"
      />
    </form>
  )
}

/** "Hammasi" va rolga tegishli janrlar; tanlangan chipni yana bosish — filtrsiz. */
function GenreChips({
  active,
  total,
  onPick,
}: {
  active: string | null
  total: number | null
  onPick: (genre: string | null) => void
}) {
  const t = useT()
  const me = useMe()
  const purposes = usePurposes()
  const chips = purposes.data ? genreChips(purposes.data, me.data?.role ?? null) : []
  const chip = (pressed: boolean) =>
    `min-h-11 shrink-0 rounded-pill border px-4 text-caption ${
      pressed
        ? 'border-ink bg-ink text-surface'
        : 'border-line bg-surface-raised text-ink hover:bg-surface-sunken'
    }`

  return (
    <div
      role="group"
      aria-label={t('library.filter')}
      className="-mx-4 flex gap-2 overflow-x-auto px-4 [scrollbar-width:none] md:mx-0 md:flex-wrap md:overflow-visible md:px-0"
    >
      <button
        type="button"
        aria-pressed={active === null}
        onClick={() => onPick(null)}
        className={chip(active === null)}
      >
        {total === null ? t('library.all') : t('library.allCount', { count: total })}
      </button>
      {chips.map((genre) => (
        <button
          key={genre}
          type="button"
          aria-pressed={active === genre}
          onClick={() => onPick(active === genre ? null : genre)}
          className={chip(active === genre)}
        >
          {genreLabel(genre, t)}
        </button>
      ))}
    </div>
  )
}

/** «Tayyorlanmoqda» — `in_progress` dagi har biri oʻz sahifasiga (`/taqdimot/:id`) olib boradi. */
function InProgressBanner({ deck }: { deck: WebDeckInProgress }) {
  const t = useT()
  const planReady = deck.status === 'outline_ready'
  const step =
    deck.status === 'rendering'
      ? 'rendering'
      : (deck.progress?.step ?? (deck.status === 'queued' ? 'queued' : null))

  return (
    <Link
      to={`/taqdimot/${deck.id}`}
      className="flex items-center gap-3 rounded-lg bg-brand-soft p-3 text-ink hover:bg-brand-soft/70 md:gap-4 md:px-5 md:py-4"
    >
      <span className="flex size-11 shrink-0 items-center justify-center rounded-md bg-brand text-on-brand md:size-12">
        <Sparkle aria-hidden="true" size={22} fill="currentColor" strokeWidth={0} />
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-1.5 md:gap-2">
        <span className="flex flex-col gap-0.5 md:flex-row md:justify-between md:gap-3">
          {/* Telefonda "Tayyorlanmoqda" chiziq ostida turadi (M_Taqdimotlar) — sarlavhada faqat mavzu. */}
          <span className="truncate text-body-strong">
            <span className="md:hidden">{deck.topic}</span>
            <span className="max-md:hidden">{t('library.inProgress', { topic: deck.topic })}</span>
          </span>
          <span className="truncate text-caption text-brand-strong md:shrink-0">
            {planReady ? t('library.planReady') : progressText(step, deck.progress, t)}
          </span>
        </span>
        {/* Nechanchi slayd ekanini API aytmaydi — chiziq faqat "ishlayapti" belgisi. */}
        <span aria-hidden="true" className="h-1.5 overflow-hidden rounded-pill bg-surface-raised">
          <span
            className={`block h-full rounded-pill bg-brand ${planReady ? 'w-full' : 'w-1/3 animate-pulse'}`}
          />
        </span>
        {!planReady && (
          <span className="text-caption text-brand-strong md:hidden">{t('library.usualTime')}</span>
        )}
      </span>
    </Link>
  )
}

/** Filtr yoki qidiruv hech narsa qoldirmadi. */
function NothingFound({ onClear }: { onClear: () => void }) {
  const t = useT()
  return (
    <div className="flex flex-col items-center gap-3 py-16 text-center">
      <h2 className="text-h3">{t('library.notFoundTitle')}</h2>
      <p className="max-w-90 text-body text-ink-muted">{t('library.notFoundText')}</p>
      <button
        type="button"
        onClick={onClear}
        className="min-h-11 rounded-sm px-2 text-body-strong text-brand-strong"
      >
        {t('library.clearFilters')}
      </button>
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
          {actions.hasPdf && (
            <button
              type="button"
              aria-label={t('library.downloadPdf')}
              title={t('library.downloadPdf')}
              disabled={actions.downloading}
              onClick={actions.downloadPdf}
              className={`${iconButton} text-ink disabled:opacity-50`}
            >
              <FileDown aria-hidden="true" size={18} strokeWidth={1.75} />
            </button>
          )}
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
