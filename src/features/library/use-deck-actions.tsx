import { useRef, useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { errorMessage } from '@/api/errors'
import type { DeckFormat, WebQueued } from '@/api/types'
import { ConfirmSheet } from '@/components/confirm-sheet'
import { useT, type MessageKey } from '@/i18n'
import { templateName } from '@/lib/catalog'
import { downloadDeck, downloadLessonPlan } from '@/lib/download'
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
 * .pptx va .pdf — teng (#357): ikkalasi ham bir bosishda. PDF hali yoʻq boʻlsa bosilganda
 * buyurtma qilinadi (`POST /library/{id}/pdf`) va kelishi bilan oʻzi yuklanadi; brauzer buni
 * toʻxtatsa ham tugma endi darhol yuklab beradi. Tayyor ekrani, kutubxona va N_Amallar uchun bitta.
 * `listed` — kutubxonadagi qator (`formats` bilan); Tayyor ekranida yoʻq.
 */
export function useDeckFiles(deck: { id: string; topic: string }, listed?: LibraryDeck) {
  const t = useT()
  // PDF ni foydalanuvchi soʻragan — kelganda yuklanadi. Render bilan bogʻliq emas, shuning uchun ref.
  const wanted = useRef(false)
  const [saving, setSaving] = useState<DeckFormat | null>(null)
  const [problem, setProblem] = useState<unknown>(null)
  const [notice, setNotice] = useState<MessageKey | null>(null)

  const save = async (format: DeckFormat) => {
    setProblem(null)
    setNotice(null)
    setSaving(format)
    try {
      await downloadDeck(deck.id, `${deck.topic.slice(0, 80)}.${format}`, format)
    } catch (error) {
      setProblem(error)
    } finally {
      setSaving(null)
    }
  }

  const pdf = usePdfFile(deck.id, listed, () => {
    if (!wanted.current) return
    wanted.current = false
    void save('pdf')
  })

  const getPdf = () => {
    if (pdf.ready) return void save('pdf')
    setProblem(null)
    setNotice(null)
    wanted.current = true
    pdf.make(undefined, {
      onSuccess: (queued) => {
        if (queued.queued) return
        wanted.current = false
        // PDF allaqachon bor — darhol. Faqat PDF boʻlib yaratilganida oʻgiradigan narsa yoʻq.
        if (queued.deck_id) void save('pdf')
        else setNotice('library.pdfSame')
      },
      onError: (error) => {
        wanted.current = false
        setProblem(error)
      },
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

  return {
    pptx: () => void save('pptx'),
    pdf: getPdf,
    /** Qaysi fayl hozir yuklanmoqda — ikkala tugma ham kutadi. */
    saving,
    /** PDF buyurtma qilingan, hali kelmagan. */
    pdfMaking: pdf.pending || pdf.making,
    feedback,
  }
}

export type DeckFiles = ReturnType<typeof useDeckFiles>

/** Dars ishlanmasi (.docx, #359) — chatga yuborilgan oʻsha fayl. */
export function useLessonPlanFile(deck: { id: string; topic: string }) {
  const [saving, setSaving] = useState(false)
  const [problem, setProblem] = useState<unknown>(null)
  const get = async () => {
    setProblem(null)
    setSaving(true)
    try {
      await downloadLessonPlan(deck.id, `${deck.topic.slice(0, 80)}.docx`)
    } catch (error) {
      setProblem(error)
    } finally {
      setSaving(false)
    }
  }
  return { get: () => void get(), saving, problem }
}

/** Yuklab olish (.pptx / .pdf) va oʻchirish — roʻyxat kartasi, N_Amallar va taqdimot sahifasi uchun bitta mantiq. */
export function useDeckActions(deck: LibraryDeck, { onRemoved }: { onRemoved?: () => void } = {}) {
  const t = useT()
  const files = useDeckFiles(deck, deck)
  const remove = useRemoveDeck(deck.id)
  const [confirming, setConfirming] = useState(false)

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
    files,
    /** .pptx bor — faqat PDF boʻlib yaratilganida yoʻq. */
    hasPptx: !isPdf(deck),
    askRemove: () => {
      remove.reset()
      setConfirming(true)
    },
    feedback: files.feedback,
    removeSheet,
  }
}
