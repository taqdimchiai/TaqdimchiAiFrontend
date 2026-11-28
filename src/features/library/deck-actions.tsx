import {
  Download,
  FileDown,
  FileText,
  MessagesSquare,
  Palette,
  PencilLine,
  Trash2,
} from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { catalogApi } from '@/api/endpoints'
import { Sheet } from '@/components/ui/sheet'
import { useT } from '@/i18n'
import { isDefence } from '@/lib/labels'
import { isPdf, useDeckMeta, type useDeckActions } from './use-deck-actions'
import type { LibraryDeck } from './use-library'

/** Shablon rasmi; rasm yoʻq boʻlsa — boʻsh blok, buzilgan rasm belgisi emas. */
export function DeckThumb({ template, className = '' }: { template: string; className?: string }) {
  const [broken, setBroken] = useState(false)
  return (
    <span className={`block overflow-hidden border border-line bg-surface-sunken ${className}`}>
      {!broken && (
        <img
          src={catalogApi.templatePictureUrl(template)}
          alt=""
          loading="lazy"
          onError={() => setBroken(true)}
          className="size-full object-cover"
        />
      )}
    </span>
  )
}

export function HandEditedBadge() {
  const t = useT()
  return (
    <span className="self-start rounded-pill bg-brand-soft px-2.5 py-0.5 text-caption text-brand-strong">
      {t('library.handEdited')}
    </span>
  )
}

type Actions = ReturnType<typeof useDeckActions>

/** N_Amallar: telefondagi "⋯" menyusi. Oʻchirish — alohida tasdiqlash oynasi. */
export function DeckActionsSheet({
  deck,
  actions,
  open,
  onClose,
}: {
  deck: LibraryDeck
  actions: Actions
  open: boolean
  onClose: () => void
}) {
  const t = useT()
  const meta = useDeckMeta()
  const row =
    'flex min-h-14 w-full items-center gap-3.5 rounded-md px-3 text-left text-body-strong hover:bg-surface-sunken disabled:opacity-50'
  const free = <span className="text-caption text-ink-muted">{t('library.free')}</span>

  return (
    <Sheet open={open} onClose={onClose} title={deck.topic} description={meta.short(deck)}>
      <ul className="flex flex-col">
        <li>
          <button
            type="button"
            className={`${row} text-ink`}
            disabled={actions.downloading}
            onClick={actions.download}
          >
            <Download aria-hidden="true" size={22} strokeWidth={1.75} />
            <span className="flex-1">
              {t(isPdf(deck) ? 'library.downloadPdf' : 'library.downloadPptx')}
            </span>
          </button>
        </li>
        {actions.hasPdf && (
          <li>
            <button
              type="button"
              className={`${row} text-ink`}
              disabled={actions.downloading}
              onClick={actions.downloadPdf}
            >
              <FileDown aria-hidden="true" size={22} strokeWidth={1.75} />
              <span className="flex-1">{t('library.downloadPdf')}</span>
            </button>
          </li>
        )}
        <li>
          <Link to={`/taqdimotlar/${deck.id}/tahrir`} className={`${row} text-ink`}>
            <PencilLine aria-hidden="true" size={22} strokeWidth={1.75} />
            <span className="flex-1">{t('library.edit')}</span>
            {free}
          </Link>
        </li>
        <li>
          <Link to={`/taqdimotlar/${deck.id}/dizayn`} className={`${row} text-ink`}>
            <Palette aria-hidden="true" size={22} strokeWidth={1.75} />
            <span className="flex-1">{t('library.restyle')}</span>
            {free}
          </Link>
        </li>
        {!isPdf(deck) && !actions.hasPdf && (
          <li>
            <button
              type="button"
              className={`${row} text-ink`}
              disabled={actions.pdfPending}
              onClick={actions.toPdf}
            >
              <FileText aria-hidden="true" size={22} strokeWidth={1.75} />
              <span className="flex-1">
                {t(actions.pdfMaking ? 'library.pdfMaking' : 'library.pdf')}
              </span>
              {free}
            </button>
          </li>
        )}
        {isDefence(deck.purpose) && (
          <li>
            <Link to={`/taqdimotlar/${deck.id}/savollar`} className={`${row} text-ink`}>
              <MessagesSquare aria-hidden="true" size={22} strokeWidth={1.75} />
              <span className="flex-1">{t('library.questions')}</span>
            </Link>
          </li>
        )}
        <li>
          <button
            type="button"
            className={`${row} text-danger`}
            onClick={() => {
              onClose()
              actions.askRemove()
            }}
          >
            <Trash2 aria-hidden="true" size={22} strokeWidth={1.75} />
            <span className="flex-1">{t('library.remove')}</span>
          </button>
        </li>
      </ul>
      {actions.feedback && <div className="px-3 pt-2">{actions.feedback}</div>}
    </Sheet>
  )
}
