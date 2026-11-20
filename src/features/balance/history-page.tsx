import { ChevronLeft } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { errorMessage } from '@/api/errors'
import { Button } from '@/components/ui/button'
import { useT, type MessageKey } from '@/i18n'
import { TransactionList, TransactionsSkeleton } from './transaction-list'
import { useTransactionHistory } from './use-balance'

type Filter = 'all' | 'in' | 'out'
const FILTERS: readonly { key: Filter; label: MessageKey }[] = [
  { key: 'all', label: 'history.all' },
  { key: 'in', label: 'history.in' },
  { key: 'out', label: 'history.out' },
]

/**
 * W_Tarix: balans va bonusning har oʻzgarishi, yangisi tepada. API filtr bermaydi —
 * "Kirim / Sarf" yuklangan sahifalar ichida saralaydi.
 */
export function HistoryPage() {
  const t = useT()
  const history = useTransactionHistory()
  const [filter, setFilter] = useState<Filter>('all')

  const items = (history.data?.pages ?? [])
    .flatMap((page) => page.items)
    .filter((item) => filter === 'all' || (filter === 'in' ? item.amount > 0 : item.amount < 0))

  return (
    <div className="mx-auto flex w-full max-w-170 flex-col gap-4 md:gap-6">
      <header className="flex items-center gap-1">
        <Link
          to="/balans"
          aria-label={t('history.back')}
          className="-ml-2 flex size-12 items-center justify-center rounded-pill text-ink hover:bg-surface-sunken"
        >
          <ChevronLeft aria-hidden="true" size={22} strokeWidth={2} />
        </Link>
        <h1 className="text-h3 md:text-h1">{t('history.title')}</h1>
      </header>

      <div
        role="radiogroup"
        aria-label={t('history.filter')}
        className="grid grid-cols-3 gap-1 rounded-md bg-surface-sunken p-1 md:max-w-100"
      >
        {FILTERS.map(({ key, label }) => (
          <button
            key={key}
            type="button"
            role="radio"
            aria-checked={filter === key}
            onClick={() => setFilter(key)}
            className={`min-h-11 rounded-sm text-body-strong ${
              filter === key ? 'bg-surface-raised text-ink' : 'text-ink-muted hover:text-ink'
            }`}
          >
            {t(label)}
          </button>
        ))}
      </div>

      {history.isPending ? (
        <div role="status" aria-busy="true">
          <span className="sr-only">{t('history.title')}</span>
          <TransactionsSkeleton rows={6} />
        </div>
      ) : history.isError && !history.isFetchNextPageError ? (
        <div role="alert" className="flex flex-col items-center gap-4 py-16 text-center">
          <p className="text-body">{errorMessage(history.error, t)}</p>
          <Button onClick={() => void history.refetch()}>{t('action.retry')}</Button>
        </div>
      ) : items.length === 0 && !history.hasNextPage ? (
        <p className="rounded-lg border border-line bg-surface-raised px-4 py-8 text-center text-body text-ink-muted">
          {t(filter === 'all' ? 'balance.empty' : 'history.emptyFilter')}
        </p>
      ) : (
        items.length > 0 && <TransactionList items={items} />
      )}

      {history.hasNextPage && (
        <div className="flex flex-col gap-2">
          {history.isFetchNextPageError && (
            <p role="alert" className="text-center text-caption text-danger">
              {errorMessage(history.error, t)}
            </p>
          )}
          <Button
            variant="secondary"
            className="min-h-12"
            disabled={history.isFetchingNextPage}
            onClick={() => void history.fetchNextPage()}
          >
            {t('history.more')}
          </Button>
        </div>
      )}
      <p className="text-center text-caption text-ink-muted">{t('history.note')}</p>
    </div>
  )
}
