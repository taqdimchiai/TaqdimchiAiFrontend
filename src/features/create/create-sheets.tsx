import { Minus, Plus, Send } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { errorMessage } from '@/api/errors'
import type { DeckLanguage, Purpose, WebMe, WebPricing } from '@/api/types'
import { TitleFields } from '@/components/title-fields'
import { Button } from '@/components/ui/button'
import { Sheet } from '@/components/ui/sheet'
import { useT } from '@/i18n'
import { safeExternalUrl } from '@/lib/external-url'
import { formatSom } from '@/lib/format'
import { formFields, metaOf, useSaveProfile, valuesOf } from '@/lib/me'
import {
  choiceFor,
  GRADES,
  MAIN_LANGUAGES,
  MORE_LANGUAGES,
  slideChoices,
  slidesLabel,
  type SlideChoice,
} from './use-create'

/** Tanlov qatori: radio + matn + oʻng tomonda belgi yoki narx. */
function Option({
  on,
  onPick,
  children,
  trailing,
}: {
  on: boolean
  onPick: () => void
  children: ReactNode
  trailing?: ReactNode
}) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={on}
      onClick={onPick}
      className={`flex min-h-14 w-full items-center gap-3 rounded-md px-3 py-2 text-left text-ink transition-colors ${
        on ? 'bg-brand-soft' : 'hover:bg-surface-sunken'
      }`}
    >
      <span className="flex min-w-0 flex-1 flex-col gap-px">{children}</span>
      {trailing}
      <span
        aria-hidden="true"
        className={`size-5.5 shrink-0 rounded-pill ${
          on ? 'border-7 border-brand bg-surface-raised' : 'border-2 border-line'
        }`}
      />
    </button>
  )
}

export function PurposeSheet({
  open,
  onClose,
  purposes,
  role,
  value,
  onPick,
}: {
  open: boolean
  onClose: () => void
  purposes: readonly { key: Purpose; role: string | null }[]
  role: string | null
  value: Purpose
  onPick: (purpose: Purpose) => void
}) {
  const t = useT()
  const [all, setAll] = useState(false)
  // Rol maʼlum boʻlsa — oʻziniki va hammaniki; "boshqa rol" havolasi qolganini ochadi.
  const shown = purposes.filter((it) => all || !role || !it.role || it.role === role)
  const hidden = shown.length < purposes.length

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={t('create.purposeTitle')}
      description={t('create.purposeLead')}
    >
      <div role="radiogroup" aria-label={t('create.purposeTitle')}>
        {shown.map(({ key }) => (
          <Option
            key={key}
            on={key === value}
            onPick={() => {
              onPick(key)
              onClose()
            }}
          >
            <span className="text-body-strong">{t(`purpose.${key}`)}</span>
            <span className="text-caption text-ink-muted">{t(`purposeHint.${key}`)}</span>
          </Option>
        ))}
      </div>
      {hidden && (
        <button
          type="button"
          onClick={() => setAll(true)}
          className="mt-1 min-h-11 px-3 text-body-strong text-brand-strong"
        >
          {t(role === 'oqituvchi' ? 'create.otherRoleStudent' : 'create.otherRoleTeacher')}
        </button>
      )}
    </Sheet>
  )
}

export function SlidesSheet({
  open,
  onClose,
  pricing,
  value,
  onPick,
}: {
  open: boolean
  onClose: () => void
  pricing: WebPricing
  value: SlideChoice
  onPick: (count: number) => void
}) {
  const t = useT()
  const tiers = slideChoices(pricing)

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={t('create.slidesTitle')}
      description={t('create.slidesLead')}
    >
      {tiers.length > 0 ? (
        <div role="radiogroup" aria-label={t('create.slidesTitle')}>
          {tiers.map((tier) => (
            <Option
              key={tier.count}
              on={tier.count === value.count}
              onPick={() => {
                onPick(tier.count)
                onClose()
              }}
              trailing={<span className="text-body-strong">{formatSom(tier.price, t)}</span>}
            >
              <span className="text-h3">{slidesLabel(tier, t)}</span>
            </Option>
          ))}
        </div>
      ) : (
        // Tier yoʻq — oraliq ichida istalgan son.
        <div className="flex items-center justify-between gap-4 px-3 py-2">
          <Button
            variant="secondary"
            aria-label={t('create.fewer')}
            disabled={value.count <= pricing.min_slide_count}
            onClick={() => onPick(value.count - 1)}
            className="size-12 px-0"
          >
            <Minus aria-hidden="true" size={20} />
          </Button>
          <span className="flex flex-col items-center" aria-live="polite">
            <span className="text-h2">{slidesLabel(value, t)}</span>
            <span className="text-caption text-ink-muted">{formatSom(value.price, t)}</span>
          </span>
          <Button
            variant="secondary"
            aria-label={t('create.more')}
            disabled={value.count >= pricing.max_slide_count}
            onClick={() => onPick(choiceFor(pricing, value.count + 1).count)}
            className="size-12 px-0"
          >
            <Plus aria-hidden="true" size={20} />
          </Button>
        </div>
      )}
    </Sheet>
  )
}

export function LanguageSheet({
  open,
  onClose,
  value,
  onPick,
}: {
  open: boolean
  onClose: () => void
  value: DeckLanguage
  onPick: (language: DeckLanguage) => void
}) {
  const t = useT()
  const [more, setMore] = useState(MORE_LANGUAGES.includes(value))
  const row = (language: DeckLanguage) => (
    <Option
      key={language}
      on={language === value}
      onPick={() => {
        onPick(language)
        onClose()
      }}
    >
      <span className="text-body-strong">{t(`deckLang.${language}`)}</span>
    </Option>
  )

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={t('create.languageTitle')}
      description={t('create.languageLead')}
    >
      <div role="radiogroup" aria-label={t('create.languageTitle')}>
        {MAIN_LANGUAGES.map(row)}
        {more ? (
          <>
            <p className="px-3 pt-3 pb-1 text-caption text-ink-muted">
              {t('create.moreLanguages')}
            </p>
            {MORE_LANGUAGES.map(row)}
          </>
        ) : (
          <button
            type="button"
            onClick={() => setMore(true)}
            className="min-h-13 w-full px-3 text-left text-body-strong text-brand-strong"
          >
            {t('create.moreLanguages')}
          </button>
        )}
      </div>
    </Sheet>
  )
}

export function GradeSheet({
  open,
  onClose,
  value,
  onPick,
}: {
  open: boolean
  onClose: () => void
  value: number | null
  onPick: (grade: number) => void
}) {
  const t = useT()
  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={t('create.gradeTitle')}
      description={t('create.gradeLead')}
    >
      <div
        role="radiogroup"
        aria-label={t('create.gradeTitle')}
        className="grid grid-cols-4 gap-2 px-2 pb-2"
      >
        {GRADES.map((grade) => {
          const on = grade === value
          return (
            <button
              key={grade}
              type="button"
              role="radio"
              aria-checked={on}
              aria-label={t('create.grade', { grade })}
              onClick={() => {
                onPick(grade)
                onClose()
              }}
              className={`h-14 rounded-md text-h3 ${
                on
                  ? 'border-2 border-brand bg-brand-soft text-brand-strong'
                  : 'border border-line bg-surface-raised text-ink hover:bg-surface-sunken'
              }`}
            >
              {grade}
            </button>
          )
        })}
      </div>
    </Sheet>
  )
}

/** N_TitulBosh: himoyada titul boʻsh — toʻldirish yoki titulsiz davom etish. */
export function TitleEmptySheet({
  open,
  onClose,
  onFill,
  onSkip,
}: {
  open: boolean
  onClose: () => void
  onFill: () => void
  onSkip: () => void
}) {
  const t = useT()
  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={t('create.titleEmpty')}
      footer={
        <div className="flex flex-col gap-1">
          <Button className="min-h-13" onClick={onFill}>
            {t('create.titleFill')}
          </Button>
          <Button variant="ghost" onClick={onSkip}>
            {t('create.titleSkip')}
          </Button>
        </div>
      }
    >
      <p className="px-3 text-body text-ink-muted">{t('create.titleEmptyText')}</p>
    </Sheet>
  )
}

/** M_Titul: titul maydonlari, "Saqlash" — profilga yoziladi, soʻng buyurtma davom etadi. */
export function TitleSheet({
  open,
  onClose,
  me,
  onSaved,
}: {
  open: boolean
  onClose: () => void
  me: WebMe
  onSaved: () => void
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
            {t('action.save')}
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

/** `@name` → `https://t.me/name`; `-100…` id ga havola yoʻq. */
function channelUrl(channel: string): string | null {
  const name = channel.trim().replace(/^@/, '')
  if (!/^[A-Za-z0-9_]{4,}$/.test(name)) return null
  return safeExternalUrl(`https://t.me/${name}`)
}

/** W_Obuna (`not_subscribed`): kanal(lar)ga havola va "tekshirish" — buyurtmani qayta yuboradi. */
export function SubscribeSheet({
  open,
  onClose,
  channels,
  missing,
  checking,
  onCheck,
}: {
  open: boolean
  onClose: () => void
  channels: readonly string[]
  missing: boolean
  checking: boolean
  onCheck: () => void
}) {
  const t = useT()
  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={t('create.subscribeTitle')}
      description={t('create.subscribeText')}
      footer={
        <div className="flex flex-col gap-2">
          {missing && (
            <p role="alert" className="text-caption text-danger">
              {t('create.subscribeMissing')}
            </p>
          )}
          <Button className="min-h-13" disabled={checking} onClick={onCheck}>
            {t('create.subscribeCheck')}
          </Button>
        </div>
      }
    >
      <ul className="flex flex-col gap-2 px-2">
        {channels.map((channel) => {
          const url = channelUrl(channel)
          return (
            <li
              key={channel}
              className="flex items-center justify-between gap-3 rounded-md border border-line px-4 py-3"
            >
              <span className="min-w-0 truncate text-body-strong">{channel}</span>
              {url && (
                <a
                  href={url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-md bg-brand-soft px-4 text-body-strong text-brand-strong"
                >
                  <Send aria-hidden="true" size={16} />
                  {t('create.subscribeOpen')}
                </a>
              )}
            </li>
          )
        })}
      </ul>
    </Sheet>
  )
}

/** W_Obuna "band" holati (`busy`). */
export function BusySheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const t = useT()
  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={t('create.busyTitle')}
      footer={
        <Button variant="secondary" className="min-h-13 w-full" onClick={onClose}>
          {t('create.busyOk')}
        </Button>
      }
    >
      <p className="px-3 text-body text-ink-muted">{t('create.busyText')}</p>
    </Sheet>
  )
}
