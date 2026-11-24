import { useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { errorMessage } from '@/api/errors'
import type { WebQueued } from '@/api/types'
import { ConfirmSheet } from '@/components/confirm-sheet'
import { useT, type MessageKey } from '@/i18n'
import { templateName } from '@/lib/catalog'
import { downloadDeck } from '@/lib/download'
import { formatDate } from '@/lib/format'
import { deckLanguageLabel, purposeLabel, slidesLabel } from '@/lib/labels'
import { usePdf, useRemoveDeck, type LibraryDeck } from './use-library'

export const isPdf = (deck: LibraryDeck) => deck.output_format === 'pdf'

/**
 * Bepul variant — taqdimotning yangi versiyasi (#302) `/taqdimot/:id` da, rejasiz kuzatiladi.
 * `queued: false` + `deck_id` — bu koʻrinish allaqachon bor: oʻsha tayyor versiya ochiladi.
 * `openExisting: false` (PDF) — tayyorini ochmaydi, chaqiruvchi xabar koʻrsatadi.
 */
export function useOpenVariant() {
  const navigate = useNavigate()
  return (queued: WebQueued, { openExisting = true }: { openExisting?: boolean } = {}) => {
    if (!queued.deck_id || (!queued.queued && !openExisting)) return false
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
 * Yuklab olish, PDF va oʻchirish — roʻyxat kartasi, N_Amallar va taqdimot sahifasi uchun
 * bitta mantiq. Xato yoki "oʻzgarish yoʻq" — `feedback` da.
 */
export function useDeckActions(deck: LibraryDeck, { onRemoved }: { onRemoved?: () => void } = {}) {
  const t = useT()
  const openVariant = useOpenVariant()
  const pdf = usePdf(deck.id)
  const remove = useRemoveDeck(deck.id)
  const [downloading, setDownloading] = useState(false)
  const [problem, setProblem] = useState<unknown>(null)
  const [notice, setNotice] = useState<MessageKey | null>(null)
  const [confirming, setConfirming] = useState(false)

  const reset = () => {
    setProblem(null)
    setNotice(null)
  }

  const download = async () => {
    reset()
    setDownloading(true)
    try {
      await downloadDeck(deck.id, `${deck.topic.slice(0, 80)}.${isPdf(deck) ? 'pdf' : 'pptx'}`)
    } catch (error) {
      setProblem(error)
    } finally {
      setDownloading(false)
    }
  }

  const toPdf = () => {
    reset()
    pdf.mutate(undefined, {
      onSuccess: (queued) => {
        // PDF — versiyaning fayli; tayyorining sahifasi .pptx beradi, PDF esa chatda.
        if (!openVariant(queued, { openExisting: false })) setNotice('library.pdfSame')
      },
      onError: setProblem,
    })
  }

  const feedback: ReactNode =
    problem !== null ? (
      <p role="alert" className="text-caption text-danger">
        {errorMessage(problem, t)}
      </p>
    ) : notice ? (
      <p role="status" className="text-caption text-ink-muted">
        {t(notice)}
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
    download: () => void download(),
    downloading,
    toPdf,
    pdfPending: pdf.isPending,
    askRemove: () => {
      remove.reset()
      setConfirming(true)
    },
    feedback,
    removeSheet,
  }
}
