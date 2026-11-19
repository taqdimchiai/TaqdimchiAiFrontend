import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { errorMessage } from '@/api/errors'
import { Button } from '@/components/ui/button'
import { PageSkeleton } from '@/components/page-skeleton'
import { useT } from '@/i18n'
import { useRestoreSession, useSessionStatus } from './use-session'

/** Himoyalangan route'lar: kirmagan foydalanuvchi `/kirish` ga, qaytish manzili bilan. */
export function AuthGuard() {
  const t = useT()
  const location = useLocation()
  const status = useSessionStatus()
  const restore = useRestoreSession(status)

  if (status === 'signed-out') {
    return <Navigate to="/kirish" replace state={{ from: location }} />
  }

  if (status === 'restoring') {
    if (restore.isError) {
      return (
        <div className="mx-auto flex max-w-md flex-col items-center gap-4 px-4 py-16 text-center">
          <p className="text-body text-ink">{errorMessage(restore.error, t)}</p>
          <Button onClick={() => void restore.refetch()}>{t('action.retry')}</Button>
        </div>
      )
    }
    return <PageSkeleton label={t('session.restoring')} />
  }

  return <Outlet />
}
