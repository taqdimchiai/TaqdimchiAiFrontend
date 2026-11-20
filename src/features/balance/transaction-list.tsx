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
        <span className="truncate text-body-strong">{t(kind?.label ?? 'txn.other')}</span>
        <span className="text-caption text-ink-muted">{formatDate(item.created_at, t)}</span>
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
