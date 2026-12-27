import { Check, ChevronRight, ExternalLink, LogOut, Wallet } from 'lucide-react'
import { useRef, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { errorMessage } from '@/api/errors'
import type { WebMe } from '@/api/types'
import { PageSkeleton } from '@/components/page-skeleton'
import { TitleFields } from '@/components/title-fields'
import { Button } from '@/components/ui/button'
import { Flag } from '@/components/ui/flag'
import { useLogout } from '@/features/auth/use-logout'
import { LANGUAGE_NAMES, useLanguage, useT } from '@/i18n'
import { useSupport } from '@/lib/catalog'
import { formatSom } from '@/lib/format'
import { landingUrl } from '@/lib/landing'
import { ROLE_CHOICES } from '@/lib/roles'
import { getTheme, setTheme } from '@/lib/theme'
import {
  displayName,
  formFields,
  initialOf,
  metaOf,
  useMe,
  useReferral,
  useSaveProfile,
  useSaveRole,
  valuesOf,
} from '@/lib/me'
import { LanguageSheet } from './language-sheet'
import { ThemeSheet } from './theme-sheet'
import { THEME_VIEW } from './theme-view'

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
  const name = displayName(me, t)
  const balance = formatSom(me.balance, t)

  return (
    <div className="mx-auto flex w-full max-w-220 flex-col gap-5 md:gap-8">
      <h1 className="mx-1 mt-4 text-h2 md:sr-only">{t('screen.profile')}</h1>

      <div className="flex items-center gap-3 px-1 md:gap-4 md:px-0">
        <span
          aria-hidden="true"
          className="flex size-13 shrink-0 items-center justify-center rounded-pill bg-brand text-h3 text-on-brand md:size-16 md:text-h2"
        >
          {initialOf(name)}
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

/** Profil «Men» (Profil / M_Profil): rolni almashtirish — `PUT /me/role`, titul maydonlari ham almashadi. */
function RoleSection({ role }: { role: string | null }) {
  const t = useT()
  const save = useSaveRole()
  // Soʻrov ketayotganda tanlangan rol darhol belgilanadi; javob `me` ni yangilaydi.
  const shown = save.isPending ? save.variables : role

  return (
    <section aria-labelledby="profile-role" className="flex flex-col gap-2.5 md:gap-3">
      <SectionHead id="profile-role" title={t('profile.roleTitle')} lead={t('profile.roleLead')} />
      <div
        role="radiogroup"
        aria-labelledby="profile-role"
        className="grid max-w-140 grid-cols-2 gap-1 rounded-md bg-surface-sunken p-1 md:gap-3 md:bg-transparent md:p-0"
      >
        {ROLE_CHOICES.map(({ key, label, hint }) => {
          const on = key === shown
          return (
            <button
              key={key}
              type="button"
              role="radio"
              aria-checked={on}
              disabled={save.isPending}
              onClick={() => {
                if (key !== role) save.mutate(key)
              }}
              className={`flex min-h-11 items-center justify-center gap-2 rounded-sm px-3 text-body-strong md:flex-col md:items-start md:justify-start md:gap-1 md:rounded-lg md:border-2 md:bg-surface-raised md:px-4.5 md:py-4 md:text-left ${
                on
                  ? 'bg-surface-raised text-ink md:border-brand'
                  : 'text-ink-muted hover:text-ink md:border-surface-sunken md:hover:border-line'
              }`}
            >
              <span className="flex items-center gap-2 md:text-h3">
                {on && (
                  <Check aria-hidden="true" size={16} className="text-brand-strong md:hidden" />
                )}
                {t(label)}
              </span>
              <span className="hidden text-caption text-ink-muted md:block">{t(hint)}</span>
            </button>
          )
        })}
      </div>
      {save.isError && (
        <p role="alert" className="px-1 text-caption text-danger md:px-0">
          {errorMessage(save.error, t)}
        </p>
      )}
    </section>
  )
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

function Settings({ balance }: { balance: string }) {
  const t = useT()
  const logout = useLogout()
  const referral = useReferral()
  const support = useSupport()
  const { language } = useLanguage()
  const [theme, pickTheme] = useState(getTheme)
  const [choosingLanguage, setChoosingLanguage] = useState(false)
  const [choosingTheme, setChoosingTheme] = useState(false)
  const ThemeIcon = THEME_VIEW[theme].icon
  const row = 'flex min-h-14 items-center justify-between gap-3 px-4 md:min-h-15 md:px-5'
  const chevron = <ChevronRight aria-hidden="true" size={18} className="shrink-0 text-ink-muted" />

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
        {chevron}
      </Link>
      <Link to="/balans/tarix" className={`${row} hover:bg-surface-sunken`}>
        <span className="text-body-strong">{t('profile.history')}</span>
        {chevron}
      </Link>
      <Link to="/profil/taklif" className={`${row} hover:bg-surface-sunken`}>
        <span className="text-body-strong">{t('profile.invite')}</span>
        <span className="flex items-center gap-3">
          {referral.data && referral.data.bonus > 0 && (
            <span className="text-body-strong text-success">
              {t('profile.inviteBonus', { bonus: formatSom(referral.data.bonus, t) })}
            </span>
          )}
          {chevron}
        </span>
      </Link>
      <button
        type="button"
        onClick={() => setChoosingLanguage(true)}
        className={`${row} w-full text-left hover:bg-surface-sunken`}
      >
        <span className="text-body-strong">{t('profile.language')}</span>
        <span className="flex items-center gap-3 text-body text-ink-muted">
          <span className="flex items-center gap-2">
            <Flag language={language} className="size-5" />
            {LANGUAGE_NAMES[language].name}
          </span>
          {chevron}
        </span>
      </button>
      <button
        type="button"
        onClick={() => setChoosingTheme(true)}
        className={`${row} w-full text-left hover:bg-surface-sunken`}
      >
        <span className="text-body-strong">{t('profile.theme')}</span>
        <span className="flex items-center gap-3 text-body text-ink-muted">
          <span className="flex items-center gap-2">
            <ThemeIcon aria-hidden="true" size={20} strokeWidth={1.75} className="shrink-0" />
            {t(THEME_VIEW[theme].label)}
          </span>
          {chevron}
        </span>
      </button>
      {support.data && (
        <a
          href={support.data.url}
          target="_blank"
          rel="noopener noreferrer"
          className={`${row} hover:bg-surface-sunken`}
        >
          <span className="text-body-strong">{t('profile.support')}</span>
          <span className="flex min-w-0 items-center gap-3 text-body text-ink-muted">
            <span className="truncate">{support.data.label}</span>
            <span className="md:hidden">{chevron}</span>
          </span>
        </a>
      )}
      <a
        href={landingUrl(language)}
        target="_blank"
        rel="noopener"
        className={`${row} hover:bg-surface-sunken`}
      >
        <span className="text-body-strong">{t('profile.about')}</span>
        <span className="flex items-center gap-3 text-body text-ink-muted">
          {new URL(landingUrl(language)).host}
          <ExternalLink aria-hidden="true" size={18} className="shrink-0" />
        </span>
      </a>
      <button
        type="button"
        disabled={logout.isPending}
        onClick={() => logout.mutate()}
        className={`${row} w-full text-body-strong text-danger hover:bg-surface-sunken disabled:opacity-50`}
      >
        {t('profile.logout')}
        <LogOut aria-hidden="true" size={18} />
      </button>
      <LanguageSheet open={choosingLanguage} onClose={() => setChoosingLanguage(false)} />
      <ThemeSheet
        open={choosingTheme}
        onClose={() => setChoosingTheme(false)}
        theme={theme}
        onTheme={(next) => {
          setTheme(next)
          pickTheme(next)
        }}
      />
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
