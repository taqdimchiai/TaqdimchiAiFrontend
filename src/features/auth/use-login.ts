import { useQuery } from '@tanstack/react-query'
import { authApi } from '@/api/endpoints'
import { queryKeys } from '@/api/query-keys'
import { tokenStore } from '@/api/token-store'
import type { WebLoginPoll } from '@/api/types'

const POLL_MS = 2000

type LoginState = WebLoginPoll['state']

/**
 * Sahifa ochilganda bitta kirish boshlanadi (`POST /auth/login`, IP boʻyicha 10/daq).
 * "Qaytadan" — `refetch()`: yangi `login_id`, yangi `bot_url`.
 */
export function useLoginStart() {
  return useQuery({
    queryKey: queryKeys.auth.start(),
    queryFn: authApi.start,
    staleTime: Infinity,
    gcTime: 0,
    retry: false,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  })
}

/**
 * `GET /auth/login/{id}` ni 2 s da soʻraydi, `state != waiting` boʻlguncha.
 * `expires_at` oʻtsa — serverni kutmasdan `expired`.
 * `done` dagi tokenlar shu yerning oʻzida token-store ga yoziladi va keshga tushmaydi.
 */
export function useLoginPoll(loginId: string | undefined, expiresAt: string | undefined) {
  const deadline = expiresAt ? Date.parse(expiresAt) : 0

  return useQuery({
    queryKey: queryKeys.auth.poll(loginId ?? ''),
    queryFn: async (): Promise<{ state: LoginState }> => {
      if (Date.now() >= deadline) return { state: 'expired' }
      const { state, tokens } = await authApi.poll(loginId ?? '')
      // Tokenlar bir marta keladi — shu zahoti xotiraga; kesh faqat holatni biladi.
      if (state === 'done' && tokens) tokenStore.set(tokens)
      return { state }
    },
    enabled: Boolean(loginId),
    refetchInterval: (query) => (isFinal(query.state.data?.state) ? false : POLL_MS),
    gcTime: 0,
    retry: 2,
    refetchOnWindowFocus: false,
  })
}

export function isFinal(state: LoginState | undefined): boolean {
  return state !== undefined && state !== 'waiting'
}
