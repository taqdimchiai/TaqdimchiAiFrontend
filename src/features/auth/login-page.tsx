import { Send, Sparkle } from 'lucide-react'
import { lazy, Suspense, useState } from 'react'
import { Link, Navigate, useSearchParams } from 'react-router-dom'
import { errorMessage } from '@/api/errors'
import { Logo } from '@/components/logo'
import { SlidesMotif } from '@/components/slides-motif'
import { Button } from '@/components/ui/button'
import { useLanguage, useT, type MessageKey } from '@/i18n'
import { useSupport } from '@/lib/catalog'
import { safeExternalUrl } from '@/lib/external-url'
import { landingUrl } from '@/lib/landing'
import { DESKTOP_QUERY, useMediaQuery } from '@/lib/media'
import { RETURN_PARAM, safeReturnPath } from './return-path'
import { clearPendingLogin, savePendingLogin, useLoginPoll, useLoginStart } from './use-login'
import { useSessionStatus } from './use-session'

const FEATURES: readonly MessageKey[] = [
  'login.featureSource',
  'login.featurePay',
  'login.featureFree',
]
const STEPS: readonly MessageKey[] = ['login.stepOpen', 'login.stepConfirm', 'login.stepReturn']

// Telefonda asosiy tugma ekran pastiga yopishadi: Instagram/Telegram brauzerida
// ekran ~750px qoladi va sahifa sigʻmaydi — tugma pastda yashirinib qolmasin.
const STICKY_CTA =
  'max-md:sticky max-md:bottom-[max(1rem,env(safe-area-inset-bottom))] max-md:shadow-card'

// QR faqat kompyuterda kerak — `qrcode` telefonda umuman yuklanmaydi.
const LoginQr = lazy(() => import('./login-qr'))

/**
 * 0-ekran: Telegram orqali kirish (artboardlar `Kirish`, `M_Kirish`).
 * Telefon — brand-soft yuqori qism va pastdan karta; `md`+ — ikki ustun.
 */
export function LoginPage() {
  const t = useT()
  const [params] = useSearchParams()
  const status = useSessionStatus()
  const { language } = useLanguage()

  if (status === 'signed-in') {
    return <Navigate to={safeReturnPath(params.get(RETURN_PARAM))} replace />
  }

  return (
    <div className="flex min-h-dvh flex-col bg-brand-soft md:flex-row md:bg-surface">
      <section
        aria-label={t('app.name')}
        className="flex flex-col gap-6 bg-brand-soft px-6 pt-7 pb-8 text-ink md:flex-1 md:justify-between md:gap-12 md:p-16"
      >
        <Logo className="h-7 w-auto self-start md:h-8" />
        <SlidesMotif
          spark
          className="w-full max-w-85 md:order-last md:max-w-120 max-md:[@media(max-height:740px)]:hidden"
        />
        <div className="flex max-w-130 flex-col gap-2 md:gap-5">
          <h1 className="text-h2 md:text-display">{t('login.heroTitle')}</h1>
          <p className="text-body text-ink-muted md:hidden">{t('login.heroLeadShort')}</p>
          <p className="hidden text-h3 font-normal text-ink-muted md:block">
            {t('login.heroLead')}
          </p>
          <ul className="hidden flex-col gap-3 md:flex">
            {FEATURES.map((key) => (
              <li key={key} className="flex items-center gap-3 text-body">
                <Sparkle aria-hidden="true" size={18} className="shrink-0 fill-spark text-spark" />
                {t(key)}
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section
        aria-labelledby="login-title"
        className="flex flex-1 flex-col rounded-t-lg bg-surface px-5 pt-6 pb-8 md:items-center md:justify-center md:rounded-none md:p-16"
      >
        <div className="flex w-full flex-1 flex-col gap-6 md:max-w-110 md:flex-none md:rounded-lg md:border md:border-line md:bg-surface-raised md:p-8">
          <div className="flex flex-col gap-2">
            <h2 id="login-title" className="text-h3 md:text-h2">
              {t('login.title')}
            </h2>
            <p className="text-body text-ink-muted">{t('login.lead')}</p>
          </div>
          <LoginPanel />
          <p className="hidden text-caption text-ink-muted md:block">
            {t('login.galleryLead')}{' '}
            <Link
              to="/dizaynlar"
              className="text-brand-strong underline underline-offset-2 hover:text-ink"
            >
              {t('login.galleryLink')}
            </Link>
          </p>
        </div>
        <a
          href={landingUrl(language)}
          className="mt-4 inline-flex min-h-11 items-center justify-center text-caption text-ink-muted underline underline-offset-2 hover:text-ink md:mt-6"
        >
          {t('login.about')}
        </a>
      </section>
    </div>
  )
}

/** Kirish holatlari: tayyorlanmoqda → boshlash → botda kutilmoqda → muddat tugadi / rad / xato. */
function LoginPanel() {
  const t = useT()
  const start = useLoginStart()
  const login = start.data
  const poll = useLoginPoll(login?.login_id, login?.expires_at)
  // Foydalanuvchi botni ochdimi — faqat koʻrinish uchun; kirish poll bilan bitadi.
  const [opened, setOpened] = useState(false)
  const botUrl = safeExternalUrl(login?.bot_url)
  const desktop = useMediaQuery(DESKTOP_QUERY)

  const restart = () => {
    clearPendingLogin()
    setOpened(false)
    void start.refetch()
  }

  const openBot = () => {
    if (login) savePendingLogin(login)
    setOpened(true)
  }

  // Davom etayotgan kirishning birinchi javobigacha — «Kirish tugamadi» bir lahzaga chiqmasin
  // (bot tasdiqlangan boʻlsa, `done` darhol kiritadi).
  const resuming = Boolean(login?.resumed) && !poll.data && !poll.isError

  if (start.isPending || start.isFetching || resuming) {
    return (
      <div role="status" aria-busy="true" className="flex flex-col gap-3">
        <span className="sr-only">{t('login.preparing')}</span>
        {STEPS.map((key) => (
          <div
            key={key}
            aria-hidden="true"
            className="h-7 animate-pulse rounded-sm bg-surface-sunken"
          />
        ))}
        <div aria-hidden="true" className="mt-3 h-14 animate-pulse rounded-md bg-surface-sunken" />
      </div>
    )
  }

  const state = poll.data?.state
  const problem = start.isError
    ? errorMessage(start.error, t)
    : !botUrl
      ? t('error.generic')
      : state === 'expired'
        ? t('login.expired')
        : state === 'declined'
          ? t('login.declined')
          : null

  if (problem) {
    return (
      <div className="flex flex-1 flex-col gap-4">
        <p role="alert" className="text-body text-ink">
          {problem}
        </p>
        <Button onClick={restart} className="mt-auto h-14 md:mt-0">
          {t('action.retry')}
        </Button>
      </div>
    )
  }

  // M_Kirish «qaytmadi»: bot shu tabda ochilgan, sahifa qayta yuklandi, tasdiq hali yoʻq.
  if (login?.resumed && !opened) {
    return (
      <div className="flex flex-1 flex-col gap-4">
        <div role="alert" className="flex flex-col gap-2">
          <p className="text-h3">{t('login.notBackTitle')}</p>
          <p className="text-body text-ink">{t('login.notBackText')}</p>
        </div>
        <a
          href={botUrl ?? undefined}
          target="_blank"
          rel="noopener noreferrer"
          onClick={openBot}
          className={`mt-auto inline-flex h-14 items-center justify-center gap-2.5 rounded-md bg-brand px-5 text-body font-bold text-on-brand transition-colors hover:bg-brand-strong md:mt-2 ${STICKY_CTA}`}
        >
          <Send aria-hidden="true" size={20} strokeWidth={1.75} />
          {t('login.confirmInBot')}
        </a>
        <Button variant="ghost" onClick={restart}>
          {t('login.restart')}
        </Button>
        <SupportLink />
      </div>
    )
  }

  if (opened) {
    return (
      <div className="flex flex-col items-center gap-4 py-2 text-center md:py-6" aria-live="polite">
        <SlidesMotif className="h-18 w-auto" />
        <p className="text-h3">{t('login.waitingTitle')}</p>
        <p className="text-body text-ink-muted">{t('login.waitingText')}</p>
        <a
          href={botUrl ?? undefined}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-11 items-center text-body-strong text-brand-strong hover:text-ink"
        >
          {t('login.reopen')}
        </a>
      </div>
    )
  }

  return (
    <div className="flex flex-1 flex-col gap-6">
      <ol className="flex flex-col gap-3">
        {STEPS.map((key, index) => (
          <li key={key} className="flex items-center gap-3 text-body">
            <span
              aria-hidden="true"
              className="flex size-7 shrink-0 items-center justify-center rounded-pill bg-brand-soft text-caption font-bold text-brand-strong"
            >
              {index + 1}
            </span>
            {t(key)}
          </li>
        ))}
      </ol>
      <a
        href={botUrl ?? undefined}
        target="_blank"
        rel="noopener noreferrer"
        onClick={openBot}
        className={`mt-auto inline-flex h-14 items-center justify-center gap-2.5 rounded-md bg-brand px-5 text-body font-bold text-on-brand transition-colors hover:bg-brand-strong md:mt-0 ${STICKY_CTA}`}
      >
        <Send aria-hidden="true" size={20} strokeWidth={1.75} />
        {t('login.button')}
      </a>
      {desktop && botUrl && (
        <div className="flex items-center gap-4 rounded-md bg-surface p-4">
          <Suspense
            fallback={
              <div
                aria-hidden="true"
                className="size-24 shrink-0 animate-pulse rounded-sm bg-surface-sunken"
              />
            }
          >
            <LoginQr url={botUrl} label={t('login.qrLabel')} />
          </Suspense>
          <p className="text-caption text-ink-muted">{t('login.qrText')}</p>
        </div>
      )}
    </div>
  )
}

/** M_Kirish «qaytmadi»: «Yordamga yozish» — `GET /support` (ochiq); manzil yoʻq boʻlsa koʻrinmaydi. */
function SupportLink() {
  const t = useT()
  const support = useSupport()
  if (!support.data) return null
  return (
    <a
      href={support.data.url}
      target="_blank"
      rel="noopener noreferrer"
      className="-mt-2 inline-flex min-h-11 items-center justify-center rounded-md text-body-strong text-brand-strong hover:text-ink"
    >
      {t('login.support')}
    </a>
  )
}
