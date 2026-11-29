import { keepPreviousData, useInfiniteQuery, useQuery, useQueryClient } from '@tanstack/react-query'
import { meApi, topupsApi } from '@/api/endpoints'
import { queryKeys } from '@/api/query-keys'
import { isTopupFinal } from '@/lib/topup'

/** Hisob / M_Hisob: "Soʻnggi toʻlovlar" — birinchi sahifaning boshi. */
export function useRecentTransactions() {
  return useQuery({
    queryKey: queryKeys.me.transactions(0),
    queryFn: () => meApi.transactions(0),
  })
}

/** D_W_Tarix (kompyuter): bitta sahifa, `page` 0 dan; almashganda eskisi koʻrinib turadi. */
export function useTransactionPage(page: number) {
  return useQuery({
    queryKey: queryKeys.me.transactions(page),
    queryFn: () => meApi.transactions(page),
    placeholderData: keepPreviousData,
  })
}

/** W_Tarix (telefon): `page` 0 dan; oxirgisidan keyin sahifa soʻralmaydi. */
export function useTransactionHistory() {
  return useInfiniteQuery({
    queryKey: queryKeys.me.history(),
    queryFn: ({ pageParam }) => meApi.transactions(pageParam),
    initialPageParam: 0,
    getNextPageParam: (last) => (last.page + 1 < last.pages ? last.page + 1 : undefined),
  })
}

/**
 * N_Tolov: `GET /topups/{id}` ni 3 s da, yakuniy holatgacha. Kredit backend
 * webhook'ida yoziladi — `paid` kelganda balans va tarix qayta oʻqiladi.
 */
export function useTopupStatus(orderId: string | null) {
  const queryClient = useQueryClient()
  return useQuery({
    queryKey: queryKeys.topups.detail(orderId ?? ''),
    queryFn: async () => {
      const topup = await topupsApi.get(orderId ?? '')
      if (topup.status === 'paid') {
        void queryClient.invalidateQueries({ queryKey: queryKeys.me.detail() })
        void queryClient.invalidateQueries({ queryKey: queryKeys.me.transactionsAll() })
      }
      return topup
    },
    enabled: orderId !== null,
    refetchInterval: (query) => (isTopupFinal(query.state.data?.status) ? false : 3000),
  })
}
