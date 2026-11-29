import { ChevronLeft } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { errorMessage } from '@/api/errors'
import type { WebTransaction } from '@/api/types'
import { Button } from '@/components/ui/button'
import { useT, type MessageKey } from '@/i18n'
import { DESKTOP_QUERY, useMediaQuery } from '@/lib/media'
import { TransactionList, TransactionTable, TransactionsSkeleton } from './transaction-list'
import { useTransactionHistory, useTransactionPage } from './use-balance'

type Filter = 'all' | 'in' | 'out'
const FILTERS: readonly { key: Filter; label: MessageKey }[] = [
  { key: 'all', label: 'history.all' },
  { key: 'in', label: 'history.in' },
  { key: 'out', label: 'history.out' },
]

const pick = (items: readonly WebTransaction[], filter: Filter) =>
  items.filter((item) => filter === 'all' || (filter === 'in' ? item.amount > 0 : item.amount < 0))

/**
 * W_Tarix / D_W_Tarix: balans va bonusning har oʻzgarishi, yangisi tepada. API filtr
 * bermaydi — "Kirim / Sarf" yuklangan yozuvlar ichida saralaydi. Telefonda roʻyxat va
 * "Yana yuklash", kompyuterda jadval (qoldiq bilan) va sahifalar.
 */
export function HistoryPage() {
  const t = useT()
  const desktop = useMediaQuery(DESKTOP_QUERY)
  const [filter, setFilter] = useState<Filter>('all')

  return (
    <div className="mx-auto flex w-full max-w-170 flex-col gap-4 md:max-w-240 md:gap-6">
      <div className="flex flex-col gap-4 md:flex-row md:flex-wrap md:items-end md:justify-between">
        <header className="flex items-center gap-1 md:flex-col md:items-start md:gap-6">
          <Link
            to="/balans"
            className="-ml-2 flex size-12 items-center justify-center rounded-pill text-ink hover:bg-surface-sunken md:ml-0 md:h-10 md:w-auto md:gap-1.5 md:rounded-sm md:text-body-strong md:text-brand-strong md:hover:bg-transparent md:hover:text-ink"
          >
            <ChevronLeft aria-hidden="true" size={22} strokeWidth={2} />
            <span className="max-md:sr-only">{t('balance.title')}</span>
          </Link>
          <div className="flex flex-col gap-1.5">
            <h1 className="text-h3 md:text-h1">{t('history.title')}</h1>
            <p className="text-body text-ink-muted max-md:hidden">{t('history.note')}</p>
          </div>
        </header>

        <div
          role="radiogroup"
          aria-label={t('history.filter')}
          className="grid grid-cols-3 gap-1 rounded-md bg-surface-sunken p-1 md:min-w-80"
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
      </div>

      {desktop ? <PagedHistory filter={filter} /> : <LoadMoreHistory filter={filter} />}

      <p className="text-center text-caption text-ink-muted md:hidden">{t('history.note')}</p>
    </div>
  )
}

function Empty({ filter }: { filter: Filter }) {
  const t = useT()
  return (
    <p className="rounded-lg border border-line bg-surface-raised px-4 py-8 text-center text-body text-ink-muted">
      {t(filter === 'all' ? 'balance.empty' : 'history.emptyFilter')}
    </p>
  )
}

function Loading() {
  const t = useT()
  return (
    <div role="status" aria-busy="true">
      <span className="sr-only">{t('history.title')}</span>
      <TransactionsSkeleton rows={6} />
    </div>
  )
}

function Failed({ error, onRetry }: { error: unknown; onRetry: () => void }) {
  const t = useT()
  return (
    <div role="alert" className="flex flex-col items-center gap-4 py-16 text-center">
      <p className="text-body">{errorMessage(error, t)}</p>
      <Button onClick={onRetry}>{t('action.retry')}</Button>
    </div>
  )
}

/** Telefon (W_Tarix): sahifalar ketma-ket qoʻshiladi. */
function LoadMoreHistory({ filter }: { filter: Filter }) {
  const t = useT()
  const history = useTransactionHistory()
  const items = pick(
    (history.data?.pages ?? []).flatMap((page) => page.items),
    filter,
  )

  return (
    <>
      {history.isPending ? (
        <Loading />
      ) : history.isError && !history.isFetchNextPageError ? (
        <Failed error={history.error} onRetry={() => void history.refetch()} />
      ) : items.length === 0 && !history.hasNextPage ? (
        <Empty filter={filter} />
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
    </>
  )
}

/** Kompyuter (D_W_Tarix): bitta sahifa jadvalda, "Oldingi / Keyingi". */
function PagedHistory({ filter }: { filter: Filter }) {
  const t = useT()
  const [page, setPage] = useState(0)
  const history = useTransactionPage(page)

  if (history.isPending) return <Loading />
  if (history.isError && !history.data) {
    return <Failed error={history.error} onRetry={() => void history.refetch()} />
  }
  const data = history.data
  // Backend oshib ketgan sahifani oxirgisiga qisadi — koʻrsatilgani javobdagi `page`.
  const current = data.page
  const items = pick(data.items, filter)

  return (
    <>
      {items.length === 0 ? <Empty filter={filter} /> : <TransactionTable items={items} />}

      {history.isError && (
        <p role="alert" className="text-center text-caption text-danger">
          {errorMessage(history.error, t)}
        </p>
      )}

      {data.pages > 1 && (
        <nav
          aria-label={t('library.pages')}
          aria-busy={history.isFetching}
          className="flex flex-wrap items-center justify-between gap-3"
        >
          <span className="text-body text-ink-muted">
            {t('history.pageOf', { page: current + 1, pages: data.pages })}
          </span>
          <div className="flex gap-2">
            <Button
              variant="secondary"
              disabled={current === 0 || history.isFetching}
              onClick={() => setPage(current - 1)}
            >
              {t('history.prev')}
            </Button>
            <Button
              variant="secondary"
              disabled={current + 1 >= data.pages || history.isFetching}
              onClick={() => setPage(current + 1)}
            >
              {t('history.next')}
            </Button>
          </div>
        </nav>
      )}
    </>
  )
}
