import { useState } from 'react'
import { errorMessage } from '@/api/errors'
import { Button } from '@/components/ui/button'
import { ChoiceRow } from '@/components/ui/choice-row'
import { Flag } from '@/components/ui/flag'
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
          const { name, script } = LANGUAGE_NAMES[value]
          return (
            <ChoiceRow
              key={value}
              on={value === picked}
              onPick={() => setPicked(value)}
              icon={<Flag language={value} className="size-8" />}
              title={name}
              sub={script}
            />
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
