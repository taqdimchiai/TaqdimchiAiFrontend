import type { ReactNode } from 'react'
import { useT } from '@/i18n'
import { Button } from './ui/button'
import { Sheet } from './ui/sheet'

/**
 * Qaytarib boʻlmaydigan amaldan oldin soʻrash (security.md "Yozuv amallari").
 * Xavfli tugma — ikkilamchi, qizil matn; "qolish" — asosiy.
 */
export function ConfirmSheet({
  open,
  onClose,
  title,
  text,
  confirm,
  keep,
  pending,
  onConfirm,
  error,
}: {
  open: boolean
  onClose: () => void
  title: string
  text: string
  confirm: string
  /** Standart — "Davom etish". */
  keep?: string
  pending: boolean
  onConfirm: () => void
  error?: ReactNode
}) {
  const t = useT()
  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={title}
      footer={
        <div className="flex flex-col gap-2">
          {error}
          <Button
            variant="secondary"
            className="min-h-13 text-danger"
            disabled={pending}
            onClick={onConfirm}
          >
            {confirm}
          </Button>
          <Button className="min-h-13" onClick={onClose}>
            {keep ?? t('deck.keep')}
          </Button>
        </div>
      }
    >
      <p className="px-3 text-body text-ink-muted">{text}</p>
    </Sheet>
  )
}
