import { useState } from 'react'
import { errorMessage } from '@/api/errors'
import { Button } from '@/components/ui/button'
import { Sheet } from '@/components/ui/sheet'
import { LANGUAGE_NAMES, LANGUAGES, useLanguage, useT, type Language } from '@/i18n'
import { useSaveLanguage } from '@/lib/me'

/** W_Til: interfeys tili (bot ham shu tilda). Kompyuterda — modal. */
export function LanguageSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const t = useT()
  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={t('language.title')}
      description={t('language.lead')}
    >
      <LanguageForm onDone={onClose} />
    </Sheet>
  )
}

/** Sheet ichi har ochilishda qaytadan chiziladi — tanlov joriy tildan boshlanadi. */
function LanguageForm({ onDone }: { onDone: () => void }) {
  const t = useT()
  const { language } = useLanguage()
  const [picked, setPicked] = useState<Language>(language)
  const save = useSaveLanguage()

  const submit = () => {
    if (picked === language) return onDone()
    save.mutate(picked, { onSuccess: onDone })
  }

  return (
    <div className="flex flex-col gap-4 px-3 pb-2">
      <div
        role="radiogroup"
        aria-label={t('language.title')}
        className="divide-y divide-surface-sunken overflow-hidden rounded-lg border border-line"
      >
        {LANGUAGES.map((value) => {
          const on = value === picked
          const { name, script } = LANGUAGE_NAMES[value]
          return (
            <button
              key={value}
              type="button"
              role="radio"
              aria-checked={on}
              onClick={() => setPicked(value)}
              className={`flex min-h-16 w-full items-center gap-3 px-4 py-2 text-left text-ink ${
                on ? 'bg-brand-soft' : 'bg-surface-raised hover:bg-surface-sunken'
              }`}
            >
              <span className="flex flex-1 flex-col">
                <span className="text-body-strong">{name}</span>
                <span className="text-caption text-ink-muted">{script}</span>
              </span>
              <span
                aria-hidden="true"
                className={`flex size-6 shrink-0 items-center justify-center rounded-pill border-2 ${
                  on ? 'border-brand' : 'border-ink-muted'
                }`}
              >
                {on && <span className="size-3 rounded-pill bg-brand" />}
              </span>
            </button>
          )
        })}
      </div>
      {save.isError && (
        <p role="alert" className="text-caption text-danger">
          {errorMessage(save.error, t)}
        </p>
      )}
      <Button className="min-h-14" disabled={save.isPending} onClick={submit}>
        {t('action.save')}
      </Button>
    </div>
  )
}
