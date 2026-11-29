import { ArrowDown, ArrowUp, Gift, RotateCcw, type LucideIcon } from 'lucide-react'
import type { WebTransaction } from '@/api/types'
import { useT, type MessageKey } from '@/i18n'
import { formatDate, formatSom } from '@/lib/format'

const KINDS: Record<string, { label: MessageKey; icon?: LucideIcon }> = {
  topup: { label: 'txn.topup' },
  bonus_signup: { label: 'txn.bonusSignup', icon: Gift },
  bonus_referral: { label: 'txn.bonusReferral', icon: Gift },
  spend: { label: 'txn.spend' },
  refund: { label: 'txn.refund', icon: RotateCcw },
  adjust: { label: 'txn.adjust' },
}

const ACCOUNTS: Record<string, MessageKey> = {
  balance: 'txn.accountBalance',
  cashback: 'txn.accountCashback',
}

const PROVIDERS: Record<string, MessageKey> = {
  payme: 'txn.topupPayme',
  click: 'txn.topupClick',
  uzum: 'txn.topupUzum',
  stars: 'txn.topupStars',
}

type T = ReturnType<typeof useT>

/** Qator nomi: "Taqdimot · 12 slayd", "Payme orqali toʻldirish" — maʼlumot boʻlmasa turi. */
function titleOf(item: WebTransaction, t: T): string {
  const provider = item.provider ? PROVIDERS[item.provider] : undefined
  if (item.kind === 'topup' && provider) return t(provider)
  if (item.kind === 'spend' && item.slide_count)
    return t('txn.spendSlides', { n: item.slide_count })
  return t(KINDS[item.kind]?.label ?? 'txn.other')
}

/** Ikkinchi satr — taqdimot mavzusi (sarf, qaytarish). */
const topicOf = (item: WebTransaction) => item.topic?.trim() || null

/** Hisob tarixi qatorlari (W_Tarix); kirim — `success`, sarf — oddiy matn. */
export function TransactionList({ items }: { items: readonly WebTransaction[] }) {
  return (
    <ul className="divide-y divide-surface-sunken overflow-hidden rounded-lg border border-line bg-surface-raised">
      {items.map((item) => (
        <TransactionRow key={item.id} item={item} />
      ))}
    </ul>
  )
}

function TransactionRow({ item }: { item: WebTransaction }) {
  const t = useT()
  const income = item.amount > 0
  const kind = KINDS[item.kind]
  const Icon = kind?.icon ?? (income ? ArrowUp : ArrowDown)
  const account = ACCOUNTS[item.account]
  return (
    <li className="flex min-h-16 items-center gap-3 px-4 py-2.5">
      <span
        aria-hidden="true"
        className={`flex size-9 shrink-0 items-center justify-center rounded-sm bg-surface ${
          income ? 'text-success' : 'text-ink'
        }`}
      >
        <Icon size={18} strokeWidth={2} />
      </span>
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="truncate text-body-strong">{titleOf(item, t)}</span>
        <span className="truncate text-caption text-ink-muted">
          {[topicOf(item), formatDate(item.created_at, t)].filter(Boolean).join(' · ')}
        </span>
      </span>
      <span className="flex shrink-0 flex-col items-end">
        <span className={`text-body-strong font-bold ${income ? 'text-success' : 'text-ink'}`}>
          {income && '+'}
          {formatSom(item.amount, t)}
        </span>
        {account && <span className="text-caption text-ink-muted">{t(account)}</span>}
      </span>
    </li>
  )
}

/** D_W_Tarix: kompyuterdagi jadval — amal, sana, hisob, summa va qoldiq (`balance_after`). */
export function TransactionTable({ items }: { items: readonly WebTransaction[] }) {
  const t = useT()
  const head = 'px-5 py-3.5 text-caption font-medium text-ink-muted'
  return (
    <div className="overflow-x-auto rounded-lg border border-line bg-surface-raised">
      <table className="w-full min-w-160 border-collapse text-body">
        <thead>
          <tr className="text-left">
            <th scope="col" className={head}>
              {t('history.colAction')}
            </th>
            <th scope="col" className={head}>
              {t('history.colDate')}
            </th>
            <th scope="col" className={head}>
              {t('history.colAccount')}
            </th>
            <th scope="col" className={`${head} text-right`}>
              {t('history.colAmount')}
            </th>
            <th scope="col" className={`${head} text-right`}>
              {t('history.colAfter')}
            </th>
          </tr>
        </thead>
        <tbody>
          {items.map((item) => {
            const income = item.amount > 0
            const kind = KINDS[item.kind]
            const Icon = kind?.icon ?? (income ? ArrowUp : ArrowDown)
            const account = ACCOUNTS[item.account]
            return (
              <tr key={item.id} className="border-t border-surface-sunken">
                <td className="px-5 py-3.5">
                  <span className="flex items-center gap-3">
                    <span
                      aria-hidden="true"
                      className={`flex size-9 shrink-0 items-center justify-center rounded-sm bg-surface ${
                        income ? 'text-success' : 'text-ink'
                      }`}
                    >
                      <Icon size={18} strokeWidth={2} />
                    </span>
                    <span className="flex min-w-0 flex-col">
                      <span className="text-body-strong">{titleOf(item, t)}</span>
                      {topicOf(item) && (
                        <span className="line-clamp-1 text-caption text-ink-muted">
                          {topicOf(item)}
                        </span>
                      )}
                    </span>
                  </span>
                </td>
                <td className="px-5 py-3.5 whitespace-nowrap text-ink-muted">
                  {formatDate(item.created_at, t)}
                </td>
                <td className="px-5 py-3.5">
                  {account && (
                    <span className="rounded-pill bg-surface px-2.5 py-0.75 text-caption">
                      {t(account)}
                    </span>
                  )}
                </td>
                <td
                  className={`px-5 py-3.5 text-right font-bold whitespace-nowrap ${
                    income ? 'text-success' : 'text-ink'
                  }`}
                >
                  {income && '+'}
                  {formatSom(item.amount, t)}
                </td>
                <td className="px-5 py-3.5 text-right whitespace-nowrap text-ink-muted">
                  {formatSom(item.balance_after, t)}
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

export function TransactionsSkeleton({ rows = 3 }: { rows?: number }) {
  return (
    <div
      aria-hidden="true"
      className="flex flex-col divide-y divide-surface-sunken rounded-lg border border-line bg-surface-raised"
    >
      {Array.from({ length: rows }, (_, index) => (
        <div key={index} className="flex min-h-16 items-center gap-3 px-4 py-2.5">
          <div className="size-9 animate-pulse rounded-sm bg-surface-sunken" />
          <div className="flex flex-1 flex-col gap-2">
            <div className="h-4 w-1/2 animate-pulse rounded-sm bg-surface-sunken" />
            <div className="h-3 w-1/4 animate-pulse rounded-sm bg-surface-sunken" />
          </div>
          <div className="h-4 w-20 animate-pulse rounded-sm bg-surface-sunken" />
        </div>
      ))}
    </div>
  )
}
