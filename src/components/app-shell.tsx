import { FilePlus2, Layers, UserRound, Wallet, type LucideIcon } from 'lucide-react'
import { useState } from 'react'
import { NavLink, Outlet } from 'react-router-dom'
import { useT, type MessageKey } from '@/i18n'
import { useServerLanguage } from '@/lib/me'
import { Logo } from './logo'
import { PhoneNavContext } from './phone-nav'
import { SidebarAccount } from './sidebar-account'

interface NavItem {
  to: string
  label: MessageKey
  icon: LucideIcon
  /** Kompyuterda yon paneldagi balans kartasi oʻrnini bosadi — faqat telefon menyusida. */
  phoneOnly?: boolean
}

const NAV: readonly NavItem[] = [
  { to: '/', label: 'nav.create', icon: FilePlus2 },
  { to: '/taqdimotlar', label: 'nav.library', icon: Layers },
  { to: '/balans', label: 'nav.balance', icon: Wallet, phoneOnly: true },
  { to: '/profil', label: 'nav.profile', icon: UserRound },
]

/**
 * Kirgan foydalanuvchi sahifalari ramkasi.
 * Telefon (< md): pastki navigatsiya. Kompyuter (≥ md): chap yon panel.
 */
export function AppShell() {
  const t = useT()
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
            {NAV.filter((item) => !item.phoneOnly).map(({ to, label, icon: Icon }) => (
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
        <ul className="grid grid-cols-4">
          {NAV.map(({ to, label, icon: Icon }) => (
            <li key={to}>
              <NavLink
                to={to}
                end={to === '/'}
                className={({ isActive }) =>
                  `flex min-h-16 flex-col items-center justify-center gap-1 text-caption transition-colors ${
                    isActive ? 'text-brand-strong' : 'text-ink-muted hover:text-ink'
                  }`
                }
              >
                <Icon aria-hidden="true" size={22} strokeWidth={1.75} />
                {t(label)}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  )
}
