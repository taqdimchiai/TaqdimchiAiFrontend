import { useT } from '@/i18n'
import { PROFILE_FIELD_MAX, type ProfileField } from './use-profile'

export type TitleValues = Record<ProfileField, string>

/**
 * Titul varagʻi maydonlari: telefonda bitta kartada qatorma-qator,
 * kompyuterda alohida inputlar panjarasi. M_Titul oynasi ham shuni ishlatadi.
 */
export function TitleFields({
  fields,
  values,
  onChange,
  onBlur,
}: {
  fields: readonly ProfileField[]
  values: TitleValues
  onChange: (field: ProfileField, value: string) => void
  onBlur?: () => void
}) {
  const t = useT()
  return (
    <div className="overflow-hidden rounded-lg border border-line bg-surface-raised md:grid md:grid-cols-2 md:gap-3 md:overflow-visible md:rounded-none md:border-0 md:bg-transparent lg:grid-cols-3">
      {fields.map((field) => (
        <label
          key={field}
          className="flex min-h-15 cursor-text flex-col gap-0.5 border-t border-surface-sunken px-4 py-2 first:border-t-0 md:min-h-0 md:gap-1.5 md:border-0 md:p-0"
        >
          <span className="text-caption text-ink-muted">{t(`profile.field.${field}`)}</span>
          <input
            type="text"
            name={field}
            value={values[field]}
            maxLength={PROFILE_FIELD_MAX}
            placeholder={t(`profile.example.${field}`)}
            onChange={(event) => onChange(field, event.target.value)}
            onBlur={onBlur}
            className="h-7 bg-transparent text-body text-ink placeholder:text-ink-muted md:h-12 md:rounded-md md:border md:border-line md:bg-surface-raised md:px-4"
          />
        </label>
      ))}
    </div>
  )
}
