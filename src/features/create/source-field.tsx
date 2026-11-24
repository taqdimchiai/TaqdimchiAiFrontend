import { FileText, Upload, X } from 'lucide-react'
import type { Ref } from 'react'
import { errorMessage } from '@/api/errors'
import { useT, type MessageKey } from '@/i18n'
import { ACCEPT, type SourceProblem } from './source'

const PROBLEM_TEXT: Record<'format' | 'unreadable' | 'tooBig', [MessageKey, MessageKey]> = {
  format: ['create.fileFormat', 'create.fileFormatHelp'],
  unreadable: ['create.fileUnreadable', 'create.fileUnreadableHelp'],
  tooBig: ['create.fileTooBig', 'create.fileTooBigHelp'],
}

/** Yashirin `<input type=file>`; ochish — `ref.current?.click()`. */
export function FileInput({
  ref,
  onFile,
}: {
  ref: Ref<HTMLInputElement>
  onFile: (file: File) => void
}) {
  return (
    <input
      ref={ref}
      type="file"
      accept={ACCEPT}
      hidden
      onChange={(event) => {
        const file = event.target.files?.[0]
        // Bir xil faylni qayta tanlash ham `change` bersin.
        event.target.value = ''
        if (file) onFile(file)
      }}
    />
  )
}

/** Yuklangan, yuklanayotgan yoki xato fayl qatori. */
export function SourceRow({
  name,
  uploading,
  problem,
  onReplace,
  onRemove,
}: {
  name: string
  uploading: boolean
  problem: SourceProblem | null
  onReplace: () => void
  onRemove?: () => void
}) {
  const t = useT()
  const status = uploading
    ? t('create.uploading')
    : problem
      ? problem.kind === 'other'
        ? errorMessage(problem.error, t)
        : t(PROBLEM_TEXT[problem.kind][0])
      : t('create.fileRead')

  return (
    <div className="flex flex-col gap-2">
      <div
        className={`flex items-center gap-3 rounded-md py-2 pr-2 pl-4 ${
          problem ? 'border border-danger bg-surface-raised' : 'bg-surface-sunken'
        }`}
      >
        <span className="flex size-11 shrink-0 items-center justify-center rounded-sm bg-brand-soft text-brand-strong">
          <FileText aria-hidden="true" size={22} strokeWidth={1.75} />
        </span>
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="truncate text-body-strong">{name}</span>
          <span
            role={problem ? 'alert' : 'status'}
            className={`text-caption ${
              uploading ? 'text-ink-muted' : problem ? 'text-danger' : 'text-success'
            }`}
          >
            {status}
          </span>
        </span>
        {!uploading && !problem && (
          <button
            type="button"
            onClick={onReplace}
            className="hidden min-h-11 rounded-sm border border-line bg-surface-raised px-3.5 text-caption text-ink md:block"
          >
            {t('create.replaceFile')}
          </button>
        )}
        {!uploading && onRemove && (
          <button
            type="button"
            aria-label={t('create.removeFile')}
            onClick={onRemove}
            className="flex size-11 shrink-0 items-center justify-center rounded-pill text-ink-muted hover:bg-surface-sunken"
          >
            <X aria-hidden="true" size={20} />
          </button>
        )}
      </div>
      {problem && (
        <div className="flex flex-col items-start gap-1 px-1">
          {problem.kind !== 'other' && (
            <p className="text-caption text-ink-muted">{t(PROBLEM_TEXT[problem.kind][1])}</p>
          )}
          <button
            type="button"
            onClick={onReplace}
            className="min-h-11 text-body-strong text-brand-strong"
          >
            {t('create.otherFile')}
          </button>
        </div>
      )}
    </div>
  )
}

/**
 * N_FaylXato pasti: Telegram'dagi faylni qanday tanlash (xatodan keyin) va
 * «Fayl yoʻqmi?» — faylsiz janrga oʻtish.
 */
export function NoFileHelp({ telegram, onWrite }: { telegram: boolean; onWrite: () => void }) {
  const t = useT()
  return (
    <div className="flex flex-col gap-1 px-1">
      {telegram && <p className="text-caption text-ink-muted">{t('create.fileTelegram')}</p>}
      <button
        type="button"
        onClick={onWrite}
        className="min-h-11 self-center text-body-strong text-brand-strong md:self-start"
      >
        {t('create.noFile')}
      </button>
    </div>
  )
}

/** Fayl hali yoʻq (N_Himoya "boʻsh" holati): katta tanlash maydoni. */
export function SourceDrop({ onPick }: { onPick: () => void }) {
  const t = useT()
  return (
    <button
      type="button"
      onClick={onPick}
      className="flex h-49 w-full flex-col items-center justify-center gap-2.5 rounded-lg border-2 border-dashed border-brand bg-surface-raised text-ink"
    >
      <span className="flex size-14 items-center justify-center rounded-md bg-brand-soft text-brand-strong">
        <Upload aria-hidden="true" size={26} strokeWidth={2} />
      </span>
      <span className="text-body-strong font-bold">{t('create.pickFile')}</span>
      <span className="text-caption text-ink-muted">{t('create.fileHint')}</span>
    </button>
  )
}
