import { Wallet } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useT, type MessageKey } from '@/i18n'
import { formatSom } from '@/lib/format'
import { displayName, initialOf, useMe } from '@/lib/me'

const ROLE_LABELS: Record<string, MessageKey> = {
  talaba: 'nav.roleTalaba',
  oqituvchi: 'nav.roleOqituvchi',
}

/**
 * Kompyuter yon panelining pasti: balans kartasi (→ `/balans`) va foydalanuvchi.
 * Yuklanayotganda skeleton; xatoda hech narsa — sahifaning oʻzi xatoni koʻrsatadi.
 */
export function SidebarAccount() {
  const t = useT()
  const me = useMe()

  if (me.isPending) {
    return (
      <div aria-hidden="true" className="mt-auto flex flex-col gap-3">
        <div className="h-17 animate-pulse rounded-lg bg-surface-sunken" />
        <div className="flex items-center gap-2.5 px-2 py-1">
          <div className="size-9 animate-pulse rounded-pill bg-surface-sunken" />
          <div className="h-4 w-28 animate-pulse rounded-sm bg-surface-sunken" />
        </div>
      </div>
    )
  }
  if (me.isError) return null

  const name = displayName(me.data, t)
  const roleKey = me.data.role ? ROLE_LABELS[me.data.role] : undefined

  return (
    <section aria-label={t('nav.account')} className="mt-auto flex flex-col gap-3">
      <Link
        to="/balans"
        className="flex items-center gap-3 rounded-lg border border-line bg-surface-raised px-4 py-3.5 text-ink transition-colors hover:bg-surface-sunken"
      >
        <span className="flex size-9 shrink-0 items-center justify-center rounded-sm bg-brand-soft text-brand-strong">
          <Wallet aria-hidden="true" size={18} strokeWidth={1.75} />
        </span>
        <span className="flex min-w-0 flex-col">
          <span className="text-caption text-ink-muted">{t('balance.balance')}</span>
          <span className="truncate text-body-strong font-bold">
            {formatSom(me.data.balance, t)}
          </span>
        </span>
      </Link>
      <div className="flex items-center gap-2.5 px-2 py-1">
        <span
          aria-hidden="true"
          className="flex size-9 shrink-0 items-center justify-center rounded-pill bg-brand font-bold text-on-brand"
        >
          {initialOf(name)}
        </span>
        <span className="flex min-w-0 flex-col">
          <span className="truncate text-caption text-ink">{name}</span>
          {roleKey && <span className="text-caption text-ink-muted">{t(roleKey)}</span>}
        </span>
      </div>
    </section>
  )
}
