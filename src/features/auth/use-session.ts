import { useQuery } from '@tanstack/react-query'
import { useSyncExternalStore } from 'react'
import { refreshSession } from '@/api/client'
import { NetworkError } from '@/api/errors'
import { queryKeys } from '@/api/query-keys'
import { tokenStore, type SessionStatus } from '@/api/token-store'

/** `restoring | signed-in | signed-out` — token-store oʻzgarsa qayta chiziladi. */
export function useSessionStatus(): SessionStatus {
  return useSyncExternalStore(tokenStore.subscribe, tokenStore.getStatus)
}

/**
 * Ilova ochilganda: refresh token bor → `POST /auth/refresh` → access xotiraga.
 * Rad etilsa token-store oʻzi tozalanadi (`signed-out` → `/kirish`).
 * Internet yoʻq boʻlsa — xato holati, refresh token saqlanadi, "Qaytadan" bilan.
 */
export function useRestoreSession(status: SessionStatus) {
  return useQuery({
    queryKey: queryKeys.session(),
    queryFn: async () => {
      const ok = await refreshSession()
      if (!ok && tokenStore.getStatus() === 'restoring') throw new NetworkError(null)
      return ok
    },
    enabled: status === 'restoring',
    retry: false,
    staleTime: Infinity,
    gcTime: 0,
  })
}
