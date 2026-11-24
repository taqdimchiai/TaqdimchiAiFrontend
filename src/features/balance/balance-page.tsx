import { ChevronLeft } from 'lucide-react'
import { Link } from 'react-router-dom'
import { errorMessage } from '@/api/errors'
import { TopupForm } from '@/components/topup-form'
import { Button } from '@/components/ui/button'
import { useT } from '@/i18n'
import { formatSom } from '@/lib/format'
import { useMe } from '@/lib/me'
import { TransactionList, TransactionsSkeleton } from './transaction-list'
import { useRecentTransactions } from './use-balance'

/** Hisobda koʻrinadigan soʻnggi yozuvlar soni; qolgani — W_Tarix. */
const RECENT = 5

/** Hisob (kompyuter) / M_Hisob (telefon): balans va bonus, toʻldirish, soʻnggi yozuvlar. */
export function BalancePage() {
  const t = useT()
  const me = useMe()

  return (
    <div className="mx-auto flex w-full max-w-220 flex-col gap-4 pb-32 md:gap-7 md:pb-0">
      <header className="flex items-center gap-1">
        {/* M_Hisob: telefonda profildan ochiladi; kompyuterda yon panel bor. */}
        <Link
          to="/profil"
          aria-label={t('balance.back')}
          className="-ml-2 flex size-12 items-center justify-center rounded-pill text-ink hover:bg-surface-sunken md:hidden"
        >
          <ChevronLeft aria-hidden="true" size={22} strokeWidth={2} />
        </Link>
        <h1 className="text-h3 md:text-h1">{t('balance.title')}</h1>
      </header>

      {me.isPending ? (
        <div aria-hidden="true" className="h-32 animate-pulse rounded-lg bg-surface-sunken" />
      ) : me.isError ? (
        <div role="alert" className="flex flex-col items-start gap-3">
          <p className="text-body">{errorMessage(me.error, t)}</p>
          <Button variant="secondary" onClick={() => void me.refetch()}>
            {t('action.retry')}
          </Button>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          <div className="flex flex-col gap-1 rounded-lg bg-brand p-5 text-on-brand md:gap-1.5 md:p-6">
            <span className="text-caption opacity-85">{t('balance.balance')}</span>
            <span className="text-h2 md:text-h1">{formatSom(me.data.balance, t)}</span>
            <span className="text-caption opacity-85 md:hidden">
              {t('balance.withBonus', { bonus: formatSom(me.data.cashback, t) })}
            </span>
            <span className="hidden text-caption opacity-85 md:inline">{t('balance.shared')}</span>
          </div>
          <div className="hidden flex-col gap-1.5 rounded-lg border border-line bg-surface-raised p-6 md:flex">
            <span className="text-caption text-ink-muted">{t('balance.bonus')}</span>
            <span className="text-h1">{formatSom(me.data.cashback, t)}</span>
            <span className="text-caption text-ink-muted">{t('balance.bonusFirst')}</span>
          </div>
        </div>
      )}

      <section
        aria-labelledby="topup-title"
        className="flex flex-col gap-3 md:gap-5 md:rounded-lg md:border md:border-line md:bg-surface-raised md:p-7"
      >
        <h2 id="topup-title" className="sr-only md:not-sr-only md:text-h3">
          {t('topup.title')}
        </h2>
        <TopupForm variant="page" />
      </section>

      <RecentTransactions />
    </div>
  )
}

function RecentTransactions() {
  const t = useT()
  const recent = useRecentTransactions()
  const items = recent.data?.items.slice(0, RECENT) ?? []

  return (
    <section aria-labelledby="recent-title" className="flex flex-col gap-2.5 md:gap-3">
      <div className="flex items-center justify-between gap-3 px-1 md:px-0">
        <h2 id="recent-title" className="text-caption text-ink-muted md:text-h3 md:text-ink">
          {t('balance.recent')}
        </h2>
        {items.length > 0 && (
          <Link
            to="/balans/tarix"
            className="flex min-h-11 items-center text-body-strong text-brand-strong hover:text-ink"
          >
            {t('balance.all')}
          </Link>
        )}
      </div>
      {recent.isPending ? (
        <TransactionsSkeleton rows={2} />
      ) : recent.isError ? (
        <div role="alert" className="flex flex-col items-start gap-3">
          <p className="text-body">{errorMessage(recent.error, t)}</p>
          <Button variant="secondary" onClick={() => void recent.refetch()}>
            {t('action.retry')}
          </Button>
        </div>
      ) : items.length === 0 ? (
        <p className="rounded-lg border border-line bg-surface-raised px-4 py-5 text-body text-ink-muted">
          {t('balance.empty')}
        </p>
      ) : (
        <TransactionList items={items} />
      )}
    </section>
  )
}
