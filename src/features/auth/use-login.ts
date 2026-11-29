import { useQuery } from '@tanstack/react-query'
import { authApi } from '@/api/endpoints'
import { queryKeys } from '@/api/query-keys'
import { tokenStore } from '@/api/token-store'
import type { WebLoginPoll, WebLoginStart } from '@/api/types'

const POLL_MS = 2000
const PENDING_KEY = 'taqdimchi.login'

type LoginState = WebLoginPoll['state']

/** `resumed` — sahifa qayta yuklangan, bot oldin ochilgan kirish davom etmoqda («Kirish tugamadi»). */
export type StartedLogin = WebLoginStart & { resumed: boolean }

/**
 * Bot ochilganda kirish shu tabning `sessionStorage` iga yoziladi: telefonda Telegramʼga oʻtganda
 * brauzer tabni yopib yuborishi mumkin, qaytganda sahifa qayta yuklanadi — yangi `login_id`
 * boshlansa, botdagi tasdiq yoʻqoladi. Token emas (`login_id` baribir `bot_url` da ochiq turadi);
 * yakuniy holatda yoki «Qaytadan»da oʻchiriladi.
 */
export function savePendingLogin(login: WebLoginStart) {
  try {
    sessionStorage.setItem(PENDING_KEY, JSON.stringify(login))
  } catch {
    // Saqlanmasa — sahifa qayta yuklanganda kirish yangidan boshlanadi xolos.
  }
}

export function clearPendingLogin() {
  try {
    sessionStorage.removeItem(PENDING_KEY)
  } catch {
    // Saqlanmagan.
  }
}

/** Muddati oʻtmagan, shakli toʻgʻri kirish; boshqasi — `null` (va oʻchiriladi). */
function readPendingLogin(): WebLoginStart | null {
  try {
    const raw = sessionStorage.getItem(PENDING_KEY)
    if (!raw) return null
    const value: unknown = JSON.parse(raw)
    const { login_id, bot_url, expires_at } = (
      typeof value === 'object' && value !== null ? value : {}
    ) as Record<string, unknown>
    if (
      typeof login_id === 'string' &&
      /^[\w-]+$/.test(login_id) &&
      typeof bot_url === 'string' &&
      typeof expires_at === 'string' &&
      Date.parse(expires_at) > Date.now()
    ) {
      return { login_id, bot_url, expires_at }
    }
  } catch {
    // Oʻqilmadi — yangi kirish.
  }
  clearPendingLogin()
  return null
}

/**
 * Sahifa ochilganda bitta kirish boshlanadi (`POST /auth/login`, IP boʻyicha 10/daq) —
 * yoki shu tabda bot ochilgan, muddati oʻtmagan kirish davom etadi.
 * "Qaytadan" — `clearPendingLogin()` + `refetch()`: yangi `login_id`, yangi `bot_url`.
 */
export function useLoginStart() {
  return useQuery({
    queryKey: queryKeys.auth.start(),
    queryFn: async (): Promise<StartedLogin> => {
      const kept = readPendingLogin()
      if (kept) return { ...kept, resumed: true }
      return { ...(await authApi.start()), resumed: false }
    },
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
      if (Date.now() >= deadline) {
        clearPendingLogin()
        return { state: 'expired' }
      }
      const { state, tokens } = await authApi.poll(loginId ?? '')
      // Tokenlar bir marta keladi — shu zahoti xotiraga; kesh faqat holatni biladi.
      if (state === 'done' && tokens) tokenStore.set(tokens)
      if (isFinal(state)) clearPendingLogin()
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
