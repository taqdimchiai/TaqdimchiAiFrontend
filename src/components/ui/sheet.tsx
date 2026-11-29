import { X } from 'lucide-react'
import { useEffect, useId, useRef, type ReactNode } from 'react'
import { useT } from '@/i18n'

/**
 * Telefonda pastdan chiqadigan oyna (`… (sheet)` artboardlari), kompyuterda modal.
 * Brauzerning `<dialog>` i: fokus ichida qoladi, `Esc` yopadi, yopilganda fokus
 * ochgan tugmaga qaytadi (ui.md "Kirish imkoniyati"). Ichi faqat ochiqligida chiziladi —
 * har ochilishda toza holat.
 */
export function Sheet({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  wide = false,
}: {
  open: boolean
  onClose: () => void
  title: string
  description?: string
  children?: ReactNode
  footer?: ReactNode
  /** Kompyuterda 640px (D_W_Rasm kabi ikki ustunli oyna); odatda 480px. */
  wide?: boolean
}) {
  const t = useT()
  const ref = useRef<HTMLDialogElement>(null)
  const titleId = useId()

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (open && !dialog.open) {
      if (typeof dialog.showModal === 'function') dialog.showModal()
      else dialog.setAttribute('open', '')
    } else if (!open && dialog.open) {
      if (typeof dialog.close === 'function') dialog.close()
      else dialog.removeAttribute('open')
    }
  }, [open])

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      // Esc: holatni biz boshqaramiz, brauzer oʻzi yopmasin.
      onCancel={(event) => {
        event.preventDefault()
        onClose()
      }}
      // Fon (dialogning oʻzi, ichidagi blok emas) bosilsa — yopiladi.
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
      className={`mx-0 mt-auto mb-0 max-h-[90dvh] w-full max-w-none rounded-t-lg bg-surface-raised p-0 text-ink shadow-card backdrop:bg-ink/50 md:m-auto ${wide ? 'md:max-w-160' : 'md:max-w-120'} md:rounded-lg dark:backdrop:bg-surface-sunken/80`}
    >
      {open && (
        <div className="flex max-h-[90dvh] flex-col">
          <div className="flex justify-center pt-2.5 md:hidden" aria-hidden="true">
            <span className="h-1.25 w-10 rounded-pill bg-line" />
          </div>
          <div className="flex items-start justify-between gap-2 pt-2 pr-2 pl-5 md:pt-4">
            <div className="flex flex-col gap-0.5 pt-2">
              <h2 id={titleId} className="text-h3">
                {title}
              </h2>
              {description && <p className="text-caption text-ink-muted">{description}</p>}
            </div>
            <button
              type="button"
              aria-label={t('action.close')}
              onClick={onClose}
              className="flex size-12 shrink-0 items-center justify-center rounded-pill text-ink hover:bg-surface-sunken"
            >
              <X aria-hidden="true" size={22} strokeWidth={2} />
            </button>
          </div>
          {/* Telefonda pastki chet iPhone uy chizigʻidan baland: footer boʻlsa — unda, boʻlmasa — mazmunda. */}
          <div
            className={`min-h-0 flex-1 overflow-y-auto px-2 pt-2 ${
              footer ? 'pb-4' : 'pb-[max(1rem,env(safe-area-inset-bottom))] md:pb-4'
            }`}
          >
            {children}
          </div>
          {footer && (
            <div className="border-t border-line px-4 pt-3 pb-[max(1.75rem,env(safe-area-inset-bottom))] md:pb-4">
              {footer}
            </div>
          )}
        </div>
      )}
    </dialog>
  )
}
