import { useMutation, useQuery } from '@tanstack/react-query'
import { topupsApi } from '@/api/endpoints'
import { queryKeys } from '@/api/query-keys'
import type { WebTopupOrder } from '@/api/types'
import { leave, safeExternalUrl } from './external-url'

/**
 * Soʻmda toʻldirish (WLCM). Qaytish manzili backendda bitta va oʻzgarmas — buyurtma
 * id'si unga qoʻshilmaydi, shuning uchun `/balans/tolov` uni shu yerdan oladi.
 */
const PENDING_KEY = 'taqdimchi.topup'

export interface PendingTopup {
  orderId: string
  /** Toʻlovdan keyin qaytiladigan taqdimot sahifasi (N_Balans dan boshlansa). */
  returnTo: string | null
}

/** Faqat sayt ichidagi yoʻl: `//boshqa.sayt` yoki `https:` emas. */
const isInternalPath = (path: unknown): path is string =>
  typeof path === 'string' && path.startsWith('/') && !path.startsWith('//')

export function savePendingTopup(pending: PendingTopup) {
  try {
    sessionStorage.setItem(PENDING_KEY, JSON.stringify(pending))
  } catch {
    // Saqlanmasa ham toʻlov oʻtadi; qaytganda sahifa buyurtmani topa olmaydi xolos.
  }
}

export function readPendingTopup(): PendingTopup | null {
  try {
    const raw = sessionStorage.getItem(PENDING_KEY)
    if (!raw) return null
    const value: unknown = JSON.parse(raw)
    if (typeof value !== 'object' || value === null) return null
    const { orderId, returnTo } = value as Record<string, unknown>
    if (typeof orderId !== 'string' || !orderId) return null
    return { orderId, returnTo: isInternalPath(returnTo) ? returnTo : null }
  } catch {
    return null
  }
}

/** `WebTopup.status` ning yakuniy qiymatlari; `created` — hali kutilmoqda. */
export const isTopupFinal = (status: string | undefined) =>
  status === 'paid' || status === 'cancelled' || status === 'refunded'

/** Toʻlov tizimlari — brend nomlari, tarjima qilinmaydi; notanishi — kalitning oʻzi. */
const PROVIDER_NAMES: Record<string, string> = {
  payme: 'Payme',
  click: 'Click',
  uzum: 'Uzum',
  paylov: 'Paylov',
}

export const providerName = (key: string) => PROVIDER_NAMES[key] ?? key

export function useTopupOptions() {
  return useQuery({ queryKey: queryKeys.topups.options(), queryFn: topupsApi.options })
}

/** Toʻlov sahifasi `https:` boʻlmasa ochilmaydi (`.claude/rules/security.md`). */
export class UnsafeCheckoutError extends Error {
  constructor() {
    super('checkout_url is not https')
    this.name = 'UnsafeCheckoutError'
  }
}

/**
 * `POST /topups` → buyurtma `sessionStorage` ga → `checkout_url` ga oʻtish.
 * Muvaffaqiyatdan keyin sahifa ketadi: tugma `isSuccess` da ham bosilmaydi.
 */
export function useStartTopup(returnTo: string | null) {
  return useMutation({
    mutationFn: async (order: WebTopupOrder) => {
      const topup = await topupsApi.create(order)
      const url = safeExternalUrl(topup.checkout_url)
      if (!url?.startsWith('https:')) throw new UnsafeCheckoutError()
      savePendingTopup({ orderId: topup.order_id, returnTo })
      leave.to(url)
      return topup
    },
  })
}
