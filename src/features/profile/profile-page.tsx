import { Check, ChevronRight, LogOut, Wallet } from 'lucide-react'
import { useRef, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { errorMessage } from '@/api/errors'
import type { DeckMeta, WebMe } from '@/api/types'
import { PageSkeleton } from '@/components/page-skeleton'
import { Button } from '@/components/ui/button'
import { useLogout } from '@/features/auth/use-logout'
import { useT, type MessageKey } from '@/i18n'
import { formatSom } from '@/lib/format'
import { getTheme, setTheme, THEMES, type Theme } from '@/lib/theme'
import { TitleFields, type TitleValues } from './title-fields'
import { formFields, PROFILE_FIELDS, useMe, useSaveProfile, type ProfileField } from './use-profile'

/** `/profil` — Profil (kompyuter) va M_Profil (telefon). */
export function ProfilePage() {
  const t = useT()
  const me = useMe()

  if (me.isPending) return <PageSkeleton label={t('screen.profile')} />
  if (me.isError) {
    return (
      <div
        role="alert"
        className="mx-auto flex max-w-md flex-col items-center gap-4 py-16 text-center"
      >
        <p className="text-body text-ink">{errorMessage(me.error, t)}</p>
        <Button onClick={() => void me.refetch()}>{t('action.retry')}</Button>
      </div>
    )
  }
  return <Profile me={me.data} />
}

function Profile({ me }: { me: WebMe }) {
  const t = useT()
  const name = me.first_name || (me.username ? `@${me.username}` : t('app.name'))
  const balance = formatSom(me.balance, t)

  return (
    <div className="mx-auto flex w-full max-w-220 flex-col gap-5 md:gap-8">
      <h1 className="mx-1 mt-4 text-h2 md:sr-only">{t('screen.profile')}</h1>

      <div className="flex items-center gap-3 px-1 md:gap-4 md:px-0">
        <span
          aria-hidden="true"
          className="flex size-13 shrink-0 items-center justify-center rounded-pill bg-ink text-h3 text-surface md:size-16 md:text-h2"
        >
          {name.replace('@', '').charAt(0).toUpperCase()}
        </span>
        <div className="flex min-w-0 flex-col">
          <p className="truncate text-body-strong font-bold md:text-h1">{name}</p>
          <p className="text-caption text-ink-muted md:text-body">
            {me.username ? `@${me.username} · ` : ''}
            {t('profile.via')}
          </p>
        </div>
      </div>

      <Link
        to="/balans"
        className="flex min-h-16 items-center gap-3 rounded-lg border border-line bg-surface-raised py-2.5 pr-3 pl-4 md:hidden"
      >
        <span className="flex size-10 shrink-0 items-center justify-center rounded-sm bg-brand-soft text-brand-strong">
          <Wallet aria-hidden="true" size={20} strokeWidth={1.75} />
        </span>
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="text-body-strong">{t('profile.balance')}</span>
          <span className="text-caption text-ink-muted">
            {balance} · {t('profile.topUp')}
          </span>
        </span>
        <ChevronRight aria-hidden="true" size={18} className="text-ink-muted" />
      </Link>

      <RoleSection role={me.role} />
      <TitleSection key={me.id} me={me} />
      <Settings balance={balance} />
    </div>
  )
}

const ROLES = [
  { key: 'talaba', label: 'role.talaba', hint: 'role.talabaHint' },
  { key: 'oqituvchi', label: 'role.oqituvchi', hint: 'role.oqituvchiHint' },
] as const satisfies readonly { key: string; label: MessageKey; hint: MessageKey }[]

/** Rol hozircha faqat koʻrsatiladi: saytda uni oʻzgartiradigan endpoint yoʻq (Trello #284). */
function RoleSection({ role }: { role: string | null }) {
  const t = useT()
  return (
    <section aria-labelledby="profile-role" className="flex flex-col gap-2.5 md:gap-3">
      <SectionHead id="profile-role" title={t('profile.roleTitle')} lead={t('profile.roleLead')} />
      <ul className="grid max-w-140 grid-cols-2 gap-1 rounded-md bg-surface-sunken p-1 md:gap-3 md:bg-transparent md:p-0">
        {ROLES.map(({ key, label, hint }) => {
          const on = key === role
          return (
            <li
              key={key}
              aria-current={on ? 'true' : undefined}
              className={`flex min-h-11 items-center justify-center gap-2 rounded-sm px-3 text-body-strong md:flex-col md:items-start md:justify-start md:gap-1 md:rounded-lg md:border-2 md:bg-surface-raised md:px-4.5 md:py-4 ${
                on
                  ? 'bg-surface-raised text-ink md:border-brand'
                  : 'text-ink-muted md:border-surface-sunken'
              }`}
            >
              <span className="flex items-center gap-2 md:text-h3">
                {on && (
                  <Check aria-hidden="true" size={16} className="text-brand-strong md:hidden" />
                )}
                {t(label)}
              </span>
              <span className="hidden text-caption text-ink-muted md:block">{t(hint)}</span>
            </li>
          )
        })}
      </ul>
      <p className="px-1 text-caption text-ink-muted md:px-0">{t('profile.roleInBot')}</p>
    </section>
  )
}

function valuesOf(profile: DeckMeta): TitleValues {
  const values = {} as TitleValues
  for (const field of PROFILE_FIELDS) values[field] = profile[field] ?? ''
  return values
}

/** Formadagi maydonlar butunligicha: boʻsh maydon `null` — backend uni tozalaydi. */
function metaOf(fields: readonly ProfileField[], values: TitleValues): DeckMeta {
  const meta: DeckMeta = {}
  for (const field of fields) meta[field] = values[field].trim() || null
  return meta
}

/**
 * Avtomatik saqlash: maydondan chiqqanda (yoki Enter) — oxirgi saqlangandan farq qilsa.
 * Forma qiymatlari mahalliy: javob kelganda yozilayotgan matn bosib ketilmaydi.
 */
function TitleSection({ me }: { me: WebMe }) {
  const t = useT()
  const fields = formFields(me)
  const [values, setValues] = useState(() => valuesOf(me.profile))
  const saved = useRef(JSON.stringify(metaOf(fields, valuesOf(me.profile))))
  const save = useSaveProfile()

  const flush = () => {
    const meta = metaOf(fields, values)
    const body = JSON.stringify(meta)
    if (body === saved.current) return
    saved.current = body
    save.mutate(meta, {
      // Saqlanmadi — keyingi urinish (blur yoki "Qaytadan") yana yuborsin.
      onError: () => {
        if (saved.current === body) saved.current = ''
      },
    })
  }

  const onSubmit = (event: FormEvent) => {
    event.preventDefault()
    flush()
  }

  return (
    <section aria-labelledby="profile-title" className="flex flex-col gap-2.5 md:gap-3">
      <SectionHead
        id="profile-title"
        title={t('profile.titleTitle')}
        lead={t('profile.titleLead')}
      />
      <form onSubmit={onSubmit} noValidate>
        <TitleFields
          fields={fields}
          values={values}
          onChange={(field, value) => setValues((prev) => ({ ...prev, [field]: value }))}
          onBlur={flush}
        />
        {/* Enter bilan yuborish uchun; koʻrinmaydi — saqlash avtomatik. */}
        <button type="submit" hidden />
      </form>
      <div
        aria-live="polite"
        className="flex min-h-11 flex-wrap items-center gap-x-3 px-1 text-caption md:px-0"
      >
        {save.isPending ? (
          <span className="text-ink-muted">{t('profile.saving')}</span>
        ) : save.isError ? (
          <>
            <span role="alert" className="text-danger">
              {errorMessage(save.error, t)}
            </span>
            <Button variant="ghost" className="min-h-11 px-3" onClick={flush}>
              {t('action.retry')}
            </Button>
          </>
        ) : save.isSuccess ? (
          <span className="flex items-center gap-1 text-success">
            <Check aria-hidden="true" size={14} />
            {t('profile.saved')}
          </span>
        ) : (
          <span className="text-ink-muted">{t('profile.autosave')}</span>
        )}
      </div>
    </section>
  )
}

const THEME_LABEL: Record<Theme, MessageKey> = {
  system: 'theme.system',
  light: 'theme.light',
  dark: 'theme.dark',
}

function Settings({ balance }: { balance: string }) {
  const t = useT()
  const logout = useLogout()
  const [theme, pickTheme] = useState(getTheme)
  const row = 'flex min-h-14 items-center justify-between gap-3 px-4 md:min-h-15 md:px-5'

  return (
    <section
      aria-label={t('profile.settings')}
      className="max-w-140 divide-y divide-surface-sunken overflow-hidden rounded-lg border border-line bg-surface-raised"
    >
      <Link to="/balans" className={`${row} hidden hover:bg-surface-sunken md:flex`}>
        <span className="flex flex-col">
          <span className="text-body-strong">{t('profile.balance')}</span>
          <span className="text-caption text-ink-muted">{balance}</span>
        </span>
        <ChevronRight aria-hidden="true" size={18} className="text-ink-muted" />
      </Link>
      <label className={row}>
        <span className="text-body-strong">{t('profile.theme')}</span>
        <select
          value={theme}
          onChange={(event) => {
            const next = event.target.value as Theme
            setTheme(next)
            pickTheme(next)
          }}
          className="h-10 rounded-sm border border-line bg-surface-raised px-3 text-body text-ink"
        >
          {THEMES.map((value) => (
            <option key={value} value={value}>
              {t(THEME_LABEL[value])}
            </option>
          ))}
        </select>
      </label>
      <button
        type="button"
        disabled={logout.isPending}
        onClick={() => logout.mutate()}
        className={`${row} w-full text-body-strong text-danger hover:bg-surface-sunken disabled:opacity-50`}
      >
        {t('profile.logout')}
        <LogOut aria-hidden="true" size={18} />
      </button>
    </section>
  )
}

function SectionHead({ id, title, lead }: { id: string; title: string; lead: string }) {
  return (
    <div className="flex flex-col gap-0.5 px-1 md:px-0">
      <h2 id={id} className="text-h3 md:text-h2">
        {title}
      </h2>
      <p className="text-caption text-ink-muted md:text-body">{lead}</p>
    </div>
  )
}
