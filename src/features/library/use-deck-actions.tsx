import { useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { errorMessage } from '@/api/errors'
import type { DeckFormat, WebQueued } from '@/api/types'
import { ConfirmSheet } from '@/components/confirm-sheet'
import { useT, type MessageKey } from '@/i18n'
import { templateName } from '@/lib/catalog'
import { downloadDeck } from '@/lib/download'
import { formatDate } from '@/lib/format'
import { deckLanguageLabel, purposeLabel, slidesLabel } from '@/lib/labels'
import { usePdfFile, useRemoveDeck, type LibraryDeck } from './use-library'

export const isPdf = (deck: LibraryDeck) => deck.output_format === 'pdf'

/**
 * Bepul variant — taqdimotning yangi versiyasi (#302) `/taqdimot/:id` da, rejasiz kuzatiladi.
 * `queued: false` + `deck_id` — bu koʻrinish allaqachon bor: oʻsha tayyor versiya ochiladi.
 * PDF bu yerdan oʻtmaydi — u versiya emas, fayl (`usePdfFile`).
 */
export function useOpenVariant() {
  const navigate = useNavigate()
  return (queued: WebQueued) => {
    if (!queued.deck_id) return false
    // `fast` — DeckPage reja bosqichini kutmaydi, "tayyorlanmoqda" ni koʻrsatadi.
    void navigate(`/taqdimot/${queued.deck_id}`, { state: { fast: true } })
    return true
  }
}

/** `Mustaqil ish · Oʻzbekcha · Halqa · 18-noyabr` (kompyuter kartasi, taqdimot sahifasi). */
export function useDeckMeta() {
  const t = useT()
  return {
    full: (deck: LibraryDeck) =>
      [
        purposeLabel(deck.purpose, t),
        slidesLabel({ count: deck.slide_count, max: null }, t),
        deckLanguageLabel(deck.language, t),
        templateName(deck.template),
        formatDate(deck.created_at, t),
      ]
        .filter(Boolean)
        .join(' · '),
    short: (deck: LibraryDeck) =>
      [
        purposeLabel(deck.purpose, t),
        slidesLabel({ count: deck.slide_count, max: null }, t),
        formatDate(deck.created_at, t),
      ]
        .filter(Boolean)
        .join(' · '),
  }
}

/**
 * Yuklab olish (.pptx va bor boʻlsa .pdf), PDF ga oʻgirish va oʻchirish — roʻyxat kartasi, N_Amallar va taqdimot sahifasi uchun
 * bitta mantiq. Xato yoki "oʻzgarish yoʻq" — `feedback` da.
 */
export function useDeckActions(deck: LibraryDeck, { onRemoved }: { onRemoved?: () => void } = {}) {
  const t = useT()
  const pdf = usePdfFile(deck.id, deck)
  const remove = useRemoveDeck(deck.id)
  const [downloading, setDownloading] = useState(false)
  const [problem, setProblem] = useState<unknown>(null)
  const [notice, setNotice] = useState<MessageKey | null>(null)
  const [confirming, setConfirming] = useState(false)

  const reset = () => {
    setProblem(null)
    setNotice(null)
  }

  const download = async (format: DeckFormat) => {
    reset()
    setDownloading(true)
    try {
      await downloadDeck(deck.id, `${deck.topic.slice(0, 80)}.${format}`, format)
    } catch (error) {
      setProblem(error)
    } finally {
      setDownloading(false)
    }
  }

  const toPdf = () => {
    reset()
    pdf.make(undefined, {
      // Faqat PDF boʻlib yaratilgan taqdimot — oʻgiradigan narsa yoʻq.
      onSuccess: (queued) => {
        if (!queued.queued && !queued.deck_id) setNotice('library.pdfSame')
      },
      onError: setProblem,
    })
  }

  const feedback: ReactNode =
    problem !== null ? (
      <p role="alert" className="text-caption text-danger">
        {errorMessage(problem, t)}
      </p>
    ) : notice || pdf.late || pdf.making ? (
      <p role="status" className="text-caption text-ink-muted">
        {t(notice ?? (pdf.late ? 'library.pdfLate' : 'library.pdfMakingNote'))}
      </p>
    ) : null

  const removeSheet = (
    <ConfirmSheet
      open={confirming}
      onClose={() => setConfirming(false)}
      title={t('library.removeTitle')}
      text={t('library.removeText', { topic: deck.topic })}
      confirm={t('library.removeConfirm')}
      keep={t('library.removeKeep')}
      pending={remove.isPending}
      onConfirm={() =>
        remove.mutate(undefined, {
          onSuccess: () => {
            setConfirming(false)
            onRemoved?.()
          },
        })
      }
      error={
        remove.isError ? (
          <p role="alert" className="text-caption text-danger">
            {errorMessage(remove.error, t)}
          </p>
        ) : undefined
      }
    />
  )

  return {
    /** Asosiy fayl: .pptx, faqat PDF boʻlsa — .pdf. */
    download: () => void download(isPdf(deck) ? 'pdf' : 'pptx'),
    downloadPdf: () => void download('pdf'),
    downloading,
    /** .pptx yonida PDF fayli ham bor. */
    hasPdf: pdf.ready && !isPdf(deck),
    toPdf,
    pdfPending: pdf.pending || pdf.making,
    pdfMaking: pdf.making,
    askRemove: () => {
      remove.reset()
      setConfirming(true)
    },
    feedback,
    removeSheet,
  }
}
