import { useState } from 'react'
import { Outlet } from 'react-router-dom'
import { errorMessage } from '@/api/errors'
import type { Role } from '@/api/types'
import { Button } from '@/components/ui/button'
import { useT } from '@/i18n'
import { displayName, useMe, useSaveRole } from '@/lib/me'
import { ROLE_CHOICES } from '@/lib/roles'

/**
 * Kirgandan keyin: `WebMe.role` null boʻlsa — avval M_Rol (rolsiz titul maydonlari va
 * janrlar tanlanmaydi). `me` yuklanayotgan yoki xato boʻlsa sahifa toʻsilmaydi — oʻzi koʻrsatadi.
 */
export function RoleGate() {
  const me = useMe()
  if (me.data && me.data.role === null) return <RolePage />
  return <Outlet />
}

/** M_Rol — «Siz kimsiz?»: talaba yoki oʻqituvchi, `PUT /me/role`. */
function RolePage() {
  const t = useT()
  const me = useMe()
  const save = useSaveRole()
  const [role, setRole] = useState<Role | null>(null)
  const name = me.data ? displayName(me.data, t) : ''

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-120 flex-col gap-7 px-5 pt-14 pb-8 md:justify-center md:pt-8">
      <div className="flex flex-col gap-2">
        <p className="text-caption text-brand-strong">{t('role.welcome', { name })}</p>
        <h1 className="text-h2">{t('role.title')}</h1>
        <p className="text-body text-ink-muted">{t('role.lead')}</p>
      </div>

      <div role="radiogroup" aria-label={t('role.label')} className="flex flex-col gap-3">
        {ROLE_CHOICES.map(({ key, label, long, icon: Icon }) => {
          const on = role === key
          return (
            <button
              key={key}
              type="button"
              role="radio"
              aria-checked={on}
              onClick={() => setRole(key)}
              className={`flex min-h-26 items-center gap-3.5 rounded-lg border-2 bg-surface-raised p-4 text-left text-ink ${
                on ? 'border-brand' : 'border-surface-sunken hover:border-line'
              }`}
            >
              <span
                aria-hidden="true"
                className={`flex size-13 shrink-0 items-center justify-center rounded-md ${
                  on ? 'bg-brand text-on-brand' : 'bg-surface text-ink'
                }`}
              >
                <Icon size={26} strokeWidth={1.75} />
              </span>
              <span className="flex min-w-0 flex-1 flex-col gap-1">
                <span className="text-h3">{t(label)}</span>
                <span className="text-caption text-ink-muted">{t(long)}</span>
              </span>
              <span
                aria-hidden="true"
                className={`size-5.5 shrink-0 rounded-pill ${
                  on ? 'border-7 border-brand' : 'border-2 border-line'
                }`}
              />
            </button>
          )
        })}
      </div>

      <div className="mt-auto flex flex-col gap-2 md:mt-0">
        {save.isError && (
          <p role="alert" className="text-caption text-danger">
            {errorMessage(save.error, t)}
          </p>
        )}
        <Button
          className="min-h-14"
          disabled={role === null || save.isPending}
          onClick={() => role && save.mutate(role)}
        >
          {t('role.continue')}
        </Button>
      </div>
    </main>
  )
}
