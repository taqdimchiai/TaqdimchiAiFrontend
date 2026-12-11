import { ImageIcon, Upload } from 'lucide-react'
import { useRef, useState } from 'react'
import { ApiError, errorMessage } from '@/api/errors'
import type { EditablePicture } from '@/api/types'
import { Button } from '@/components/ui/button'
import { Sheet } from '@/components/ui/sheet'
import { useT } from '@/i18n'
import { useFindPicture, useUploadPicture } from './use-edit'

/** Backend `media/upload.MAX_BYTES` — undan kattasi 413; soʻrovsiz toʻxtatiladi. */
export const PICTURE_MAX_MB = 10
const PICTURE_MAX_BYTES = PICTURE_MAX_MB * 1024 * 1024
/** Backend `seen` chegarasi (`PictureSearch.seen` maxItems). */
const SEEN_MAX = 100

/** Rasm katagi: rasm boʻlsa oʻzi, boʻlmasa — nima uchun izlangani (yoki boʻsh). */
export function PictureFrame({
  picture,
  alt,
  className = '',
  empty,
}: {
  picture: EditablePicture | null | undefined
  alt: string
  className?: string
  empty?: string
}) {
  if (picture?.url) {
    return (
      <img src={picture.url} alt={alt} className={`object-cover ${className}`} loading="lazy" />
    )
  }
  return (
    <span
      className={`flex items-center justify-center gap-1.5 bg-surface-sunken p-2 text-center text-caption text-ink-muted ${className}`}
    >
      {empty ?? <ImageIcon aria-hidden="true" size={20} strokeWidth={1.75} />}
    </span>
  )
}

/**
 * W_Rasm — bitta blokning rasmini almashtirish: boshqa soʻz bilan qidirish yoki
 * oʻz rasmini yuklash. Tanlangani faqat "Shu rasmni qoʻyish" da tahrirga oʻtadi,
 * saqlash — umumiy "Saqlash va qayta chizish" bilan.
 */
export function PictureSheet({
  deckId,
  picture,
  slideTitle,
  chosen,
  open,
  onClose,
  onApply,
}: {
  deckId: string
  picture: EditablePicture | null
  /** D_W_Rasm: tavsifda "4-slayd · <sarlavha>". */
  slideTitle?: string
  chosen: EditablePicture | undefined
  open: boolean
  onClose: () => void
  onApply: (picture: EditablePicture) => void
}) {
  const t = useT()
  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={t('edit.pictureTitle')}
      description={
        picture
          ? [t('edit.slideN', { n: picture.slide }), slideTitle?.trim()].filter(Boolean).join(' · ')
          : undefined
      }
      wide
    >
      {picture && (
        <PictureForm
          key={picture.path}
          deckId={deckId}
          picture={picture}
          chosen={chosen}
          onApply={onApply}
          onCancel={onClose}
        />
      )}
    </Sheet>
  )
}

function PictureForm({
  deckId,
  picture,
  chosen,
  onApply,
  onCancel,
}: {
  deckId: string
  picture: EditablePicture
  chosen: EditablePicture | undefined
  onApply: (picture: EditablePicture) => void
  onCancel: () => void
}) {
  const t = useT()
  const find = useFindPicture(deckId)
  const upload = useUploadPicture(deckId)
  const fileRef = useRef<HTMLInputElement>(null)
  const [query, setQuery] = useState(chosen?.query ?? picture.query)
  const [candidate, setCandidate] = useState<EditablePicture | undefined>(chosen)
  const [missing, setMissing] = useState(false)
  const [tooBig, setTooBig] = useState(false)
  const [dragging, setDragging] = useState(false)
  // Shu oynada koʻrsatilganlar — har bosishda yangisi kelsin.
  const [seen, setSeen] = useState<number[]>(() =>
    [picture.asset_id, chosen?.asset_id].filter((id): id is number => id != null),
  )

  const reset = () => {
    setMissing(false)
    setTooBig(false)
    find.reset()
    upload.reset()
  }

  const take = (found: EditablePicture) => {
    setCandidate(found)
    if (found.asset_id != null) {
      const id = found.asset_id
      setSeen((ids) => [...ids.filter((x) => x !== id), id].slice(-SEEN_MAX))
    }
  }

  const another = () => {
    reset()
    const words = query.trim()
    find.mutate(
      { path: picture.path, query: words && words !== picture.query ? words : null, seen },
      {
        onSuccess: (answer) => {
          if (answer.found && answer.picture) take(answer.picture)
          else setMissing(true)
        },
      },
    )
  }

  const send = (file: File) => {
    reset()
    if (file.size > PICTURE_MAX_BYTES) {
      setTooBig(true)
      return
    }
    upload.mutate(
      { path: picture.path, file },
      { onSuccess: (answer) => answer.picture && take(answer.picture) },
    )
  }

  const busy = find.isPending || upload.isPending
  const failure = find.error ?? upload.error
  const problem = tooBig
    ? t('edit.pictureTooBig', { mb: PICTURE_MAX_MB })
    : failure instanceof ApiError && failure.status === 413
      ? t('edit.pictureTooBig', { mb: PICTURE_MAX_MB })
      : failure
        ? errorMessage(failure, t)
        : missing
          ? t('edit.pictureMissing')
          : null

  return (
    <div className="flex flex-col gap-4 px-3 pb-1">
      <div className="grid grid-cols-2 gap-2">
        <figure className="m-0 flex flex-col gap-1.5">
          <figcaption className="px-1 text-caption text-ink-muted">
            {t('edit.pictureCurrent')}
          </figcaption>
          <PictureFrame
            picture={picture}
            alt={t('edit.pictureCurrent')}
            empty={picture.query}
            className="aspect-[4/3] w-full rounded-md border border-line"
          />
        </figure>
        <figure className="m-0 flex flex-col gap-1.5">
          <figcaption className="px-1 text-caption text-ink-muted">
            {t('edit.pictureNew')}
          </figcaption>
          {candidate ? (
            <PictureFrame
              picture={candidate}
              alt={t('edit.pictureNew')}
              empty={candidate.query}
              className="aspect-[4/3] w-full rounded-md border-2 border-brand"
            />
          ) : (
            <span className="flex aspect-[4/3] w-full items-center justify-center rounded-md border border-dashed border-line bg-surface p-2 text-center text-caption text-ink-muted">
              {t('edit.pictureNone')}
            </span>
          )}
        </figure>
      </div>
      {candidate?.credit && (
        <p className="-mt-2 px-1 text-caption text-ink-muted">{candidate.credit}</p>
      )}

      <label className="-mb-2.5 px-1 text-caption text-ink-muted" htmlFor="picture-query">
        {t('edit.pictureQuery')}
      </label>
      <form
        className="flex gap-2"
        onSubmit={(event) => {
          event.preventDefault()
          another()
        }}
      >
        <input
          id="picture-query"
          type="text"
          value={query}
          maxLength={200}
          onChange={(event) => setQuery(event.target.value)}
          className="h-13 min-w-0 flex-1 rounded-md border border-line-strong bg-surface px-4 text-body text-ink"
        />
        {/* Kompyuterda brend tugma va toʻliq yozuv (D_W_Rasm), telefonda qisqasi. */}
        <Button
          type="submit"
          variant="secondary"
          className="h-13 md:border-transparent md:bg-brand md:px-6 md:text-on-brand md:hover:bg-brand-strong"
          disabled={busy}
        >
          <span className="md:hidden">{t('edit.pictureAnother')}</span>
          <span className="max-md:hidden">{t('edit.pictureAnotherLong')}</span>
        </Button>
      </form>
      {problem && (
        <p role="alert" className="-mt-2 px-1 text-caption text-danger">
          {problem}
        </p>
      )}
      {busy && (
        <p role="status" className="-mt-2 px-1 text-caption text-ink-muted">
          {t(upload.isPending ? 'edit.pictureUploading' : 'edit.pictureSearching')}
        </p>
      )}

      <button
        type="button"
        disabled={busy}
        onClick={() => fileRef.current?.click()}
        // Kompyuterda faylni shu yerga tashlash ham mumkin.
        onDragOver={(event) => {
          if (busy) return
          event.preventDefault()
          setDragging(true)
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(event) => {
          event.preventDefault()
          setDragging(false)
          const file = event.dataTransfer.files[0]
          if (file && !busy) send(file)
        }}
        className={`flex min-h-16 items-center gap-3 rounded-md border-2 border-dashed px-4 py-2 text-left hover:bg-surface-sunken disabled:cursor-not-allowed disabled:opacity-50 ${
          dragging ? 'border-brand bg-brand-soft' : 'border-line'
        }`}
      >
        <span className="flex size-10 shrink-0 items-center justify-center rounded-sm bg-brand-soft text-brand-strong">
          <Upload aria-hidden="true" size={20} strokeWidth={1.75} />
        </span>
        <span className="flex flex-col">
          <span className="text-body-strong">{t('edit.pictureUpload')}</span>
          <span className="text-caption text-ink-muted md:hidden">
            {t('edit.pictureUploadHint', { mb: PICTURE_MAX_MB })}
          </span>
          <span className="text-caption text-ink-muted max-md:hidden">
            {t('edit.pictureDropHint', { mb: PICTURE_MAX_MB })}
          </span>
        </span>
      </button>
      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        hidden
        onChange={(event) => {
          const file = event.target.files?.[0]
          event.target.value = ''
          if (file) send(file)
        }}
      />

      <div className="flex flex-col md:flex-row md:justify-end md:gap-3">
        <Button variant="secondary" className="min-h-13 max-md:hidden" onClick={onCancel}>
          {t('edit.cancel')}
        </Button>
        <Button
          className="min-h-14 md:min-h-13 md:px-6"
          disabled={!candidate || busy}
          onClick={() => candidate && onApply(candidate)}
        >
          {t('edit.pictureApply')}
        </Button>
      </div>
    </div>
  )
}
