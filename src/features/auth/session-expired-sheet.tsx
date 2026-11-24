import { useQueryClient } from '@tanstack/react-query'
import { LockKeyhole, Send } from 'lucide-react'
import { useLocation, useNavigate } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { Sheet } from '@/components/ui/sheet'
import { useT } from '@/i18n'
import { loginUrl } from './return-path'

/**
 * N_GenXato «sessiya»: refresh rad etildi. Sahifa ostida qoladi (qoralama saqlangan),
 * kirgach shu manzilga qaytiladi. Yopish ham kirishga olib boradi — ostidagi sahifa
 * tokensiz ishlamaydi.
 */
export function SessionExpiredSheet({ open }: { open: boolean }) {
  const t = useT()
  const location = useLocation()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const signIn = () => {
    // Boshqa akkaunt bilan kirilishi mumkin — eski foydalanuvchi maʼlumoti keshda qolmasin.
    queryClient.clear()
    void navigate(loginUrl(`${location.pathname}${location.search}`), { replace: true })
  }

  return (
    <Sheet
      open={open}
      onClose={signIn}
      title={t('session.expiredTitle')}
      footer={
        <Button className="min-h-14 w-full" onClick={signIn}>
          <Send aria-hidden="true" size={20} strokeWidth={1.75} />
          {t('login.button')}
        </Button>
      }
    >
      <div className="flex flex-col items-center gap-4 px-3 pb-2 text-center">
        <span className="flex size-16 items-center justify-center rounded-pill bg-brand-soft text-brand-strong">
          <LockKeyhole aria-hidden="true" size={30} strokeWidth={1.75} />
        </span>
        <p className="text-body text-ink-muted">{t('session.expiredText')}</p>
      </div>
    </Sheet>
  )
}
