import { ArrowRight, Check, LoaderCircle, X } from 'lucide-react'
import { useRef, useState, type ReactNode } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ApiError, errorMessage } from '@/api/errors'
import { Button } from '@/components/ui/button'
import { useApprove, useDeck } from '@/features/deck/use-deck'
import { useT } from '@/i18n'
import { templateName } from '@/lib/catalog'
import { safeExternalUrl } from '@/lib/external-url'
import { formatSom } from '@/lib/format'
import { slidesLabel } from '@/lib/labels'
import { useMe } from '@/lib/me'
import { providerName, readPendingTopup, type PendingDeck } from '@/lib/topup'
import { useTopupStatus } from './use-balance'

const primaryLink =
  'flex min-h-14 items-center justify-center gap-3 rounded-md bg-brand px-5 text-body-strong text-on-brand hover:bg-brand-strong'
const secondaryLink =
  'flex min-h-12 items-center justify-center text-body-strong text-brand-strong hover:text-ink'

/**
 * N_Tolov: toʻlov tizimidan qaytish (`WLCM_WEB_RETURN_URL`). Manzilda buyurtma yoʻq —
 * u toʻlovdan oldin `sessionStorage` ga yozilgan. Kredit webhook'da; sayt faqat kutadi.
 */
export function PaymentPage() {
  const t = useT()
  const [pending] = useState(readPendingTopup)
  const topup = useTopupStatus(pending?.orderId ?? null)
  const me = useMe()

  if (!pending) {
    return (
      <Screen tone="fail" title={t('payment.unknownTitle')} text={t('payment.unknownText')}>
        <Link to="/balans" className={primaryLink}>
          {t('payment.toBalance')}
        </Link>
      </Screen>
    )
  }
  if (topup.isError) {
    return (
      <Screen tone="fail" title={t('payment.checkFailed')} text={errorMessage(topup.error, t)}>
        <Button className="min-h-14" onClick={() => void topup.refetch()}>
          {t('action.retry')}
        </Button>
        <Link to="/balans" className={secondaryLink}>
          {t('payment.toBalance')}
        </Link>
      </Screen>
    )
  }

  const status = topup.data?.status
  const backToDeck = pending.returnTo && (
    <Link to={pending.returnTo} className={secondaryLink}>
      {t('payment.toDeck')}
    </Link>
  )

  if (status === 'paid') {
    const balance = (
      <div className="flex min-w-52 flex-col gap-0.5 rounded-lg border border-line bg-surface-raised px-6 py-4">
        <span className="text-caption text-ink-muted">{t('payment.newBalance')}</span>
        {me.data && !me.isFetching ? (
          <span className="text-h3">{formatSom(me.data.balance, t)}</span>
        ) : (
          <span
            aria-hidden="true"
            className="mx-auto h-7 w-32 animate-pulse rounded-sm bg-surface-sunken"
          />
        )}
      </div>
    )
    if (pending.deck) return <PaidForDeck saved={pending.deck} balance={balance} />
    return (
      <Screen
        tone="paid"
        title={t('payment.paidTitle')}
        text={t(pending.returnTo ? 'payment.paidTextDeck' : 'payment.paidText')}
        extra={balance}
      >
        <Link to={pending.returnTo ?? '/balans'} className={`${primaryLink} justify-between`}>
          <span>{t(pending.returnTo ? 'payment.toDeck' : 'payment.toBalance')}</span>
          <ArrowRight aria-hidden="true" size={20} strokeWidth={2} />
        </Link>
      </Screen>
    )
  }
  if (status === 'cancelled' || status === 'refunded') {
    return (
      <Screen
        tone="fail"
        title={t(status === 'refunded' ? 'payment.refundedTitle' : 'payment.failTitle')}
        text={t(status === 'refunded' ? 'payment.refundedText' : 'payment.failText')}
      >
        <Link to="/balans" className={primaryLink}>
          {t('payment.again')}
        </Link>
        {backToDeck}
      </Screen>
    )
  }

  // `created` (yoki hali kelmagan javob): toʻlov tizimi tasdiqlashini kutamiz.
  const checkout = safeExternalUrl(topup.data?.checkout_url)
  return (
    <Screen
      tone="wait"
      title={t('payment.waitTitle')}
      text={t('payment.waitText', {
        provider: topup.data ? providerName(topup.data.provider) : t('payment.gateway'),
      })}
      extra={
        topup.data && (
          <span className="text-caption text-ink-muted">
            {t('payment.amount', { amount: formatSom(topup.data.amount, t) })}
          </span>
        )
      }
    >
      <Button
        variant="secondary"
        className="min-h-14 border-line-strong"
        disabled={topup.isFetching}
        onClick={() => void topup.refetch()}
      >
        {t('payment.check')}
      </Button>
      {checkout?.startsWith('https:') && (
        <a href={checkout} className={secondaryLink}>
          {t('payment.reopen')}
        </a>
      )}
      {backToDeck}
    </Screen>
  )
}

/**
 * N_Tolov (taqdimot uchun toʻldirilgan): N_Balans dan oldingi tanlov saqlangan — shu bilan
 * `approve`. Narx — `WebGeneration.charge`; reja endi `outline_ready` emas boʻlsa
 * (boshqa tabda tasdiqlangan, `wrong_state`) — faqat taqdimotga qaytish.
 */
function PaidForDeck({ saved, balance }: { saved: PendingDeck; balance: ReactNode }) {
  const t = useT()
  const navigate = useNavigate()
  const deck = useDeck(saved.id)
  const approve = useApprove(saved.id)
  // Pul bilan bogʻliq: ikki tez bosish `isPending` qayta chizilishidan oldin keladi.
  const sending = useRef(false)
  const path = `/taqdimot/${saved.id}`
  const data = deck.data
  const ready = data?.status === 'outline_ready'
  const template = saved.choice.template ?? data?.template

  const text =
    data && ready && template
      ? t('payment.paidTextChoice', {
          slides: slidesLabel({ count: data.slide_count, max: data.slide_max }, t),
          template: templateName(template),
          total: formatSom(data.charge, t),
        })
      : t('payment.paidTextDeck')

  const start = () => {
    if (sending.current) return
    sending.current = true
    approve.mutate(saved.choice, {
      onSettled: (_, error) => {
        if (error) sending.current = false
      },
      onSuccess: () => void navigate(path, { replace: true, state: { approved: true } }),
      onError: (error) => {
        // Reja holati oʻzgargan — qayta oʻqiymiz, tugma "Taqdimotga qaytish" ga aylanadi.
        if (error instanceof ApiError && error.refusal === 'wrong_state') void deck.refetch()
      },
    })
  }

  const settledElsewhere = (data && !ready) || deck.isError
  return (
    <Screen tone="paid" title={t('payment.paidTitle')} text={text} extra={balance}>
      {approve.isError &&
        !(approve.error instanceof ApiError && approve.error.refusal === 'wrong_state') && (
          <p role="alert" className="text-center text-caption text-danger">
            {errorMessage(approve.error, t)}
          </p>
        )}
      {settledElsewhere ? (
        <Link to={path} className={`${primaryLink} justify-between`}>
          <span>{t('payment.toDeck')}</span>
          <ArrowRight aria-hidden="true" size={20} strokeWidth={2} />
        </Link>
      ) : (
        <>
          <Button
            className="min-h-14"
            disabled={!ready || approve.isPending || approve.isSuccess}
            onClick={start}
          >
            {t('payment.start')}
          </Button>
          <Link
            to={path}
            state={{ design: true, template, titleAsked: true }}
            className={secondaryLink}
          >
            {t('payment.changeDesign')}
          </Link>
        </>
      )}
    </Screen>
  )
}

const BADGE = {
  wait: { className: 'bg-brand-soft text-brand', icon: LoaderCircle },
  paid: { className: 'bg-success text-surface-raised', icon: Check },
  fail: { className: 'bg-danger text-surface-raised', icon: X },
} as const

function Screen({
  tone,
  title,
  text,
  extra,
  children,
}: {
  tone: keyof typeof BADGE
  title: string
  text: string
  extra?: ReactNode
  children?: ReactNode
}) {
  const { className, icon: Icon } = BADGE[tone]
  return (
    <div className="mx-auto flex min-h-[calc(100dvh-10rem)] w-full max-w-110 flex-col px-2 md:min-h-[70dvh]">
      <div
        role="status"
        className="flex flex-1 flex-col items-center justify-center gap-5 py-8 text-center"
      >
        <span
          aria-hidden="true"
          className={`flex size-22 items-center justify-center rounded-pill ${className}`}
        >
          <Icon
            size={40}
            strokeWidth={tone === 'wait' ? 2 : 2.5}
            className={tone === 'wait' ? 'motion-safe:animate-spin' : undefined}
          />
        </span>
        <div className="flex flex-col gap-2">
          <h1 className="text-h2">{title}</h1>
          <p className="text-body text-ink-muted">{text}</p>
        </div>
        {extra}
      </div>
      <div className="flex flex-col gap-2">{children}</div>
    </div>
  )
}
