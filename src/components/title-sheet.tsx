import { useState } from 'react'
import { errorMessage } from '@/api/errors'
import type { WebMe } from '@/api/types'
import { useT } from '@/i18n'
import { formFields, metaOf, useSaveProfile, valuesOf } from '@/lib/me'
import { TitleFields } from './title-fields'
import { Button } from './ui/button'
import { Sheet } from './ui/sheet'

/** M_Titul: titul maydonlari, "Saqlash" — profilga yoziladi, soʻng chaqirgan oqim davom etadi. */
export function TitleSheet({
  open,
  onClose,
  me,
  onSaved,
  saveLabel,
}: {
  open: boolean
  onClose: () => void
  me: WebMe
  onSaved: () => void
  /** Tugma matni; dizayn ekranidan ochilganda — "Saqlash va tayyorlash". */
  saveLabel?: string
}) {
  const t = useT()
  const save = useSaveProfile()
  const fields = formFields(me)
  const [values, setValues] = useState(() => valuesOf(me.profile))

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={t('profile.titleTitle')}
      description={t('create.titleSheetLead')}
      footer={
        <div className="flex flex-col gap-2">
          {save.isError && (
            <p role="alert" className="text-caption text-danger">
              {errorMessage(save.error, t)}
            </p>
          )}
          <Button
            className="min-h-13"
            disabled={save.isPending}
            onClick={() => save.mutate(metaOf(fields, values), { onSuccess: onSaved })}
          >
            {saveLabel ?? t('action.save')}
          </Button>
        </div>
      }
    >
      <div className="px-2 md:px-3">
        <TitleFields
          fields={fields}
          values={values}
          onChange={(field, value) => setValues((prev) => ({ ...prev, [field]: value }))}
        />
      </div>
    </Sheet>
  )
}
