import {
  ChevronLeft,
  Download,
  Ellipsis,
  FileDown,
  FileText,
  MessagesSquare,
  Palette,
  PencilLine,
} from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ApiError, errorMessage } from '@/api/errors'
import { DeckRating } from '@/components/deck-rating'
import { PageSkeleton } from '@/components/page-skeleton'
import { Button } from '@/components/ui/button'
import { useT } from '@/i18n'
import { isDefence } from '@/lib/labels'
import { DeckActionsSheet, DeckThumb, HandEditedBadge } from './deck-actions'
import { isPdf, useDeckActions, useDeckMeta } from './use-deck-actions'
import { useLibraryDeck, type LibraryDeck } from './use-library'

/** Kutubxonadagi taqdimot yoʻqligi yoki xatosi — N_Taqdimot, "Holat" ning umumiy koʻrinishi. */
export function DeckMissing({ error, onRetry }: { error: unknown; onRetry: () => void }) {
  const t = useT()
  const missing = error instanceof ApiError && error.status === 404
  return (
    <div
      role="alert"
      className="mx-auto flex max-w-md flex-col items-center gap-4 py-16 text-center"
    >
      <p className="text-body text-ink">{missing ? t('deck.notFound') : errorMessage(error, t)}</p>
      {missing ? (
        <Link
          to="/taqdimotlar"
          className="min-h-11 content-center text-body-strong text-brand-strong"
        >
          {t('nav.library')}
        </Link>
      ) : (
        <Button onClick={onRetry}>{t('action.retry')}</Button>
      )}
    </div>
  )
}

/** Telefonda ikonka, kompyuterda "‹ Taqdimotlar" (D_W_Savollar dagi kabi). */
export function BackToLibrary({ to = '/taqdimotlar' }: { to?: string }) {
  const t = useT()
  return (
    <Link
      to={to}
      aria-label={t('library.back')}
      className="inline-flex min-h-11 items-center gap-1.5 self-start rounded-sm text-body-strong text-brand-strong max-md:size-12 max-md:justify-center max-md:text-ink"
    >
      <ChevronLeft aria-hidden="true" size={22} strokeWidth={2} />
      <span className="max-md:sr-only">{t('nav.library')}</span>
    </Link>
  )
}

/** `/taqdimotlar/:id` — N_Taqdimot: koʻrinish, yuklab olish va bepul amallar. */
export function LibraryDeckPage() {
  const { id = '' } = useParams()
  const t = useT()
  const { query, deck } = useLibraryDeck(id)

  if (query.isPending) return <PageSkeleton label={t('screen.libraryDeck')} />
  if (query.isError || !deck) {
    return <DeckMissing error={query.error} onRetry={() => void query.refetch()} />
  }
  return <DeckDetail deck={deck} />
}

function DeckDetail({ deck }: { deck: LibraryDeck }) {
  const t = useT()
  const navigate = useNavigate()
  const meta = useDeckMeta()
  const actions = useDeckActions(deck, { onRemoved: () => void navigate('/taqdimotlar') })
  const [menu, setMenu] = useState(false)

  return (
    <div className="mx-auto flex w-full max-w-170 flex-col gap-4 md:gap-6">
      <header className="flex items-center justify-between">
        <BackToLibrary />
        <button
          type="button"
          aria-label={t('library.more')}
          onClick={() => setMenu(true)}
          className="flex size-12 items-center justify-center rounded-pill text-ink hover:bg-surface-sunken"
        >
          <Ellipsis aria-hidden="true" size={22} />
        </button>
      </header>

      <DeckThumb template={deck.template} className="aspect-video w-full rounded-lg" />

      <div className="flex flex-col gap-1.5 px-1 md:px-0">
        <h1 className="text-h3 md:text-h2">{deck.topic}</h1>
        <p className="text-caption text-ink-muted md:text-body">{meta.full(deck)}</p>
        {deck.hand_edited && <HandEditedBadge />}
      </div>

      <Button className="min-h-14" disabled={actions.downloading} onClick={actions.download}>
        <Download aria-hidden="true" size={20} />
        {t(isPdf(deck) ? 'library.downloadPdf' : 'library.downloadPptx')}
      </Button>
      {actions.feedback}

      <div className="grid grid-cols-3 gap-2 md:gap-3">
        <Tile
          to={`/taqdimotlar/${deck.id}/tahrir`}
          icon={<PencilLine aria-hidden="true" size={22} strokeWidth={1.75} />}
        >
          {t('library.edit')}
        </Tile>
        <Tile
          to={`/taqdimotlar/${deck.id}/dizayn`}
          icon={<Palette aria-hidden="true" size={22} strokeWidth={1.75} />}
        >
          {t('library.restyleShort')}
        </Tile>
        {actions.hasPdf ? (
          <button
            type="button"
            disabled={actions.downloading}
            onClick={actions.downloadPdf}
            className={tileClass}
          >
            <FileDown aria-hidden="true" size={22} strokeWidth={1.75} />
            {t('library.downloadPdfShort')}
          </button>
        ) : (
          <button
            type="button"
            disabled={isPdf(deck) || actions.pdfPending}
            onClick={actions.toPdf}
            className={tileClass}
          >
            <FileText aria-hidden="true" size={22} strokeWidth={1.75} />
            {t(actions.pdfMaking ? 'library.pdfMaking' : 'library.pdf')}
          </button>
        )}
      </div>
      <p className="-mt-1 text-center text-caption text-ink-muted">{t('library.freeNote')}</p>

      {isDefence(deck.purpose) && (
        <Link
          to={`/taqdimotlar/${deck.id}/savollar`}
          className="flex min-h-14 items-center gap-3 rounded-md border border-line bg-surface-raised px-4 text-body-strong text-ink hover:bg-surface-sunken"
        >
          <MessagesSquare aria-hidden="true" size={22} strokeWidth={1.75} />
          {t('library.questions')}
        </Link>
      )}

      <DeckRating deckId={deck.id} />

      <DeckActionsSheet deck={deck} actions={actions} open={menu} onClose={() => setMenu(false)} />
      {actions.removeSheet}
    </div>
  )
}

const tileClass =
  'flex min-h-21 flex-col items-center justify-center gap-1.5 rounded-md border border-line bg-surface-raised px-1 text-center text-caption text-ink hover:bg-surface-sunken disabled:cursor-not-allowed disabled:opacity-50'

function Tile({ to, icon, children }: { to: string; icon: ReactNode; children: ReactNode }) {
  return (
    <Link to={to} className={tileClass}>
      {icon}
      {children}
    </Link>
  )
}
