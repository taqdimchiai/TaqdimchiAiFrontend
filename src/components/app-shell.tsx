import { FilePlus2, Layers, Plus, SquareStack, UserRound, type LucideIcon } from 'lucide-react'
import { useState } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { useT, type MessageKey } from '@/i18n'
import { useServerLanguage } from '@/lib/me'
import { Logo } from './logo'
import { PhoneNavContext } from './phone-nav'
import { SidebarAccount } from './sidebar-account'

interface NavItem {
  to: string
  label: MessageKey
  /** Kompyuterdagi yon panel ikonkasi. */
  icon: LucideIcon
  /** Telefondagi pastki menyu ikonkasi (N_Yaratish). */
  phoneIcon: LucideIcon
  /** Shu yoʻllar ham shu bandni faol qiladi. */
  also?: readonly string[]
}

// Telefonda 3 ta band (N_Yaratish): balansga Profil orqali kiriladi, shuning uchun
// `/balans` ochiq boʻlsa Profil faol turadi.
const NAV: readonly NavItem[] = [
  { to: '/', label: 'nav.create', icon: FilePlus2, phoneIcon: Plus },
  { to: '/taqdimotlar', label: 'nav.library', icon: Layers, phoneIcon: SquareStack },
  { to: '/profil', label: 'nav.profile', icon: UserRound, phoneIcon: UserRound, also: ['/balans'] },
]

function isUnder(pathname: string, path: string) {
  return pathname === path || pathname.startsWith(`${path}/`)
}

/**
 * Kirgan foydalanuvchi sahifalari ramkasi.
 * Telefon (< md): pastki navigatsiya. Kompyuter (≥ md): chap yon panel.
 */
export function AppShell() {
  const t = useT()
  const { pathname } = useLocation()
  useServerLanguage()
  // Yaratish ustasi 2-savoldan boshlab pastki menyuni yashiradi (N_Yaratish).
  const [navHidden, setNavHidden] = useState(false)

  return (
    <div className="min-h-dvh md:flex">
      <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col gap-8 border-r border-line bg-surface-raised px-4 py-6 md:flex">
        <NavLink to="/" className="rounded-sm px-3 text-ink" aria-label={t('app.name')}>
          <Logo className="h-8 w-auto" />
        </NavLink>
        <nav aria-label={t('nav.label')}>
          <ul className="flex flex-col gap-1">
            {NAV.map(({ to, label, icon: Icon }) => (
              <li key={to}>
                <NavLink
                  to={to}
                  end={to === '/'}
                  className={({ isActive }) =>
                    `flex min-h-11 items-center gap-3 rounded-md px-3 text-body-strong transition-colors ${
                      isActive
                        ? 'bg-brand-soft text-brand-strong'
                        : 'text-ink-muted hover:bg-surface-sunken hover:text-ink'
                    }`
                  }
                >
                  <Icon aria-hidden="true" size={20} strokeWidth={1.75} />
                  {t(label)}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
        <SidebarAccount />
      </aside>

      <main
        className={`min-w-0 flex-1 px-4 pt-6 md:px-10 md:pt-10 md:pb-10 ${
          navHidden
            ? 'pb-[calc(3rem+env(safe-area-inset-bottom))]'
            : 'pb-[calc(7rem+env(safe-area-inset-bottom))]'
        }`}
      >
        <PhoneNavContext value={setNavHidden}>
          <Outlet />
        </PhoneNavContext>
      </main>

      <nav
        aria-label={t('nav.label')}
        hidden={navHidden}
        className="fixed inset-x-0 bottom-0 z-10 border-t border-line bg-surface-raised pb-[env(safe-area-inset-bottom)] md:hidden"
      >
        <ul className="grid grid-cols-3 px-2 pt-1.5">
          {NAV.map(({ to, label, phoneIcon: Icon, also }) => {
            // `NavLink` `aria-current` ni faqat oʻz yoʻlida qoʻyadi, `also` uchun — oʻzimiz.
            const active =
              (to === '/' ? pathname === '/' : isUnder(pathname, to)) ||
              (also?.some((path) => isUnder(pathname, path)) ?? false)
            return (
              <li key={to}>
                <Link
                  to={to}
                  aria-current={active ? 'page' : undefined}
                  className={`group flex min-h-16 flex-col items-center justify-center gap-0.5 text-caption transition-colors ${
                    active
                      ? 'is-active font-bold text-brand-strong'
                      : 'text-ink-muted hover:text-ink'
                  }`}
                >
                  <span className="flex h-7.5 w-14 items-center justify-center rounded-pill group-[.is-active]:bg-brand-soft">
                    <Icon aria-hidden="true" size={22} strokeWidth={to === '/' ? 2 : 1.75} />
                  </span>
                  {t(label)}
                </Link>
              </li>
            )
          })}
        </ul>
      </nav>
    </div>
  )
}
