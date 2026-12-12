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
import { errorMessage } from '@/api/errors'
import { Button } from '@/components/ui/button'
import { Sheet } from '@/components/ui/sheet'
import { useT } from '@/i18n'
import { isDefence } from '@/lib/labels'
import {
  useDeckMeta,
  useLessonPlanFile,
  type DeckFiles,
  type useDeckActions,
} from './use-deck-actions'
import type { LibraryDeck } from './use-library'

/**
 * Shablonning titul slaydi — dizayn galereyasidagi karta bilan bir xil. Sahifalari yoʻq
 * shablonda keng rasmga, u ham boʻlmasa — boʻsh blokka tushadi (buzilgan rasm belgisi emas).
 */
export function DeckThumb({ template, className = '' }: { template: string; className?: string }) {
  const sources = [catalogApi.templatePageUrl(template, 1), catalogApi.templatePictureUrl(template)]
  const [failed, setFailed] = useState(0)
  const src = sources[failed]
  return (
    <span className={`block overflow-hidden border border-line bg-surface-sunken ${className}`}>
      {src && (
        <img
          key={src}
          src={src}
          alt=""
          loading="lazy"
          onError={() => setFailed((count) => count + 1)}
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

/**
 * Dars ishlanmasi (#359) — Tayyor ekrani va taqdimot sahifasida, "Komissiya savollari" kartasi
 * kabi. `waiting` — ishlanma hali yozilmoqda: karta bor, lekin bosilmaydi.
 */
export function LessonPlanCard({
  deck,
  waiting = false,
}: {
  deck: { id: string; topic: string }
  waiting?: boolean
}) {
  const t = useT()
  const plan = useLessonPlanFile(deck)
  return (
    <div className="flex flex-col gap-1.5">
      <button
        type="button"
        aria-label={t('library.downloadLessonPlan')}
        aria-busy={waiting || plan.saving}
        disabled={waiting || plan.saving}
        onClick={plan.get}
        className="flex min-h-16 items-center gap-3 rounded-lg border border-line bg-surface-raised py-2.5 pr-3 pl-4 text-left text-ink hover:bg-surface-sunken disabled:cursor-not-allowed disabled:opacity-70"
      >
        <span className="flex size-10 shrink-0 items-center justify-center rounded-sm bg-brand-soft text-brand">
          <FileText aria-hidden="true" size={20} strokeWidth={1.75} />
        </span>
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="text-body-strong">{t('library.lessonPlan')}</span>
          <span className="text-caption text-ink-muted">
            {t(waiting ? 'deck.lessonPlanWriting' : 'deck.lessonPlanHint')}
          </span>
        </span>
        {!waiting && <Download aria-hidden="true" size={18} className="shrink-0 text-ink-muted" />}
      </button>
      {plan.problem !== null && (
        <p role="alert" className="text-caption text-danger">
          {errorMessage(plan.problem, t)}
        </p>
      )}
    </div>
  )
}

/**
 * PPTX va PDF — yonma-yon, teng (#357). PDF hali yoʻq boʻlsa bosish uni tayyorlatadi va
 * kelganda oʻzi yuklanadi; shu vaqt tugma "Tayyorlanmoqda…" boʻlib turadi.
 * `pptx` false — taqdimot faqat PDF boʻlib yaratilgan.
 */
export function DownloadButtons({
  files,
  pptx = true,
  variant = 'primary',
  className = '',
}: {
  files: DeckFiles
  pptx?: boolean
  variant?: 'primary' | 'soft'
  /** Tugma balandligi kabi oʻlchamlar. */
  className?: string
}) {
  const t = useT()
  const busy = files.saving !== null
  const button = `min-w-0 flex-1 px-3 ${className}`
  return (
    <div role="group" aria-label={t('library.download')} className="flex gap-2">
      {pptx && (
        <Button
          variant={variant}
          className={button}
          aria-label={t('library.downloadPptx')}
          disabled={busy}
          onClick={files.pptx}
        >
          <Download aria-hidden="true" size={20} className="shrink-0" />
          {t('library.pptx')}
        </Button>
      )}
      {files.pdfMaking ? (
        <Button variant="waiting" className={button} disabled>
          {t('library.pdfMakingShort')}
        </Button>
      ) : (
        <Button
          variant={variant}
          className={button}
          aria-label={t('library.downloadPdf')}
          disabled={busy}
          onClick={files.pdf}
        >
          <Download aria-hidden="true" size={20} className="shrink-0" />
          {t('library.pdf')}
        </Button>
      )}
    </div>
  )
}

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
  const { files } = actions
  const row =
    'flex min-h-14 w-full items-center gap-3.5 rounded-md px-3 text-left text-body-strong hover:bg-surface-sunken disabled:opacity-50'
  const free = <span className="text-caption text-ink-muted">{t('library.free')}</span>

  return (
    <Sheet open={open} onClose={onClose} title={deck.topic} description={meta.short(deck)}>
      <ul className="flex flex-col">
        {actions.hasPptx && (
          <li>
            <button
              type="button"
              className={`${row} text-ink`}
              disabled={files.saving !== null}
              onClick={files.pptx}
            >
              <Download aria-hidden="true" size={22} strokeWidth={1.75} />
              <span className="flex-1">{t('library.downloadPptx')}</span>
            </button>
          </li>
        )}
        <li>
          <button
            type="button"
            className={`${row} text-ink`}
            disabled={files.saving !== null || files.pdfMaking}
            onClick={files.pdf}
          >
            <FileDown aria-hidden="true" size={22} strokeWidth={1.75} />
            <span className="flex-1">
              {t(files.pdfMaking ? 'library.pdfMaking' : 'library.downloadPdf')}
            </span>
          </button>
        </li>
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
        {deck.has_lesson_plan && <LessonPlanRow deck={deck} className={`${row} text-ink`} />}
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

/** N_Amallar dagi qator: dars ishlanmasini yuklab olish. */
function LessonPlanRow({ deck, className }: { deck: LibraryDeck; className: string }) {
  const t = useT()
  const plan = useLessonPlanFile(deck)
  return (
    <li>
      <button type="button" className={className} disabled={plan.saving} onClick={plan.get}>
        <FileText aria-hidden="true" size={22} strokeWidth={1.75} />
        <span className="flex-1">{t('library.downloadLessonPlan')}</span>
      </button>
      {plan.problem !== null && (
        <p role="alert" className="px-3 text-caption text-danger">
          {errorMessage(plan.problem, t)}
        </p>
      )}
    </li>
  )
}
