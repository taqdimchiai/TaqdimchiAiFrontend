import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { decksApi } from '@/api/endpoints'
import { queryKeys } from '@/api/query-keys'
import type { WebApprove, WebGeneration } from '@/api/types'
import type { MessageKey, TFunction } from '@/i18n'

/**
 * Poll toʻxtaydigan holatlar (api.md "Kuzatiladigan"). `failed` yakuniy emas,
 * lekin oʻzi oʻzgarmaydi — `retry` dan keyin kuzatuv qayta yoqiladi.
 */
const SETTLED = new Set(['outline_ready', 'done', 'failed', 'cancelled'])
export const isSettled = (status: string | undefined) => status !== undefined && SETTLED.has(status)

const POLL_MS = 2000

/** `GET /decks/{id}` — 2 s da bir, `SETTLED` gacha. Tab yashirin boʻlsa TanStack oʻzi toʻxtatadi. */
export function useDeck(deckId: string) {
  return useQuery({
    queryKey: queryKeys.decks.detail(deckId),
    queryFn: () => decksApi.get(deckId),
    refetchInterval: (query) => (isSettled(query.state.data?.status) ? false : POLL_MS),
    staleTime: 0,
  })
}

/**
 * approve / retry / cancel: javob `decks.detail(id)` ga, balans (`me`) qayta oʻqiladi
 * (api.md "Mutatsiyalar"). Pul bilan bogʻliq — optimistic update yoʻq.
 */
function useDeckAction<Args>(deckId: string, run: (args: Args) => Promise<WebGeneration>) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: run,
    onSuccess: (deck) => {
      queryClient.setQueryData(queryKeys.decks.detail(deckId), deck)
      void queryClient.invalidateQueries({ queryKey: queryKeys.me.all() })
    },
  })
}

export function useApprove(deckId: string) {
  return useDeckAction(deckId, (choice: WebApprove) => decksApi.approve(deckId, choice))
}

export function useRetry(deckId: string) {
  return useDeckAction(deckId, () => decksApi.retry(deckId))
}

export function useCancel(deckId: string) {
  return useDeckAction(deckId, () => decksApi.cancel(deckId))
}

/** Reja tasdiqlangandan keyingi qadamlar — "tayyorlanmoqda" ekrani shulardan. */
const AFTER_PLAN = new Set(['step_writing', 'step_reviewing', 'step_drawing', 'rendering'])

/**
 * Qaysi ekran: reja yozilmoqda / reja (+ dizayn) / tayyorlanmoqda / tayyor / xato / bekor.
 * `queued` ikki joyda boʻladi (buyurtmadan va tasdiqlashdan keyin) — `approved` farqlaydi.
 */
export type DeckStage = 'planning' | 'plan' | 'working' | 'ready' | 'failed' | 'cancelled'

export function stageOf(deck: WebGeneration, approved: boolean): DeckStage {
  switch (deck.status) {
    case 'outline_ready':
      return 'plan'
    case 'rendering':
      return 'working'
    case 'done':
      return 'ready'
    case 'failed':
      return 'failed'
    case 'cancelled':
      return 'cancelled'
    default: {
      const step = deck.progress?.step
      return approved || (step && AFTER_PLAN.has(step)) ? 'working' : 'planning'
    }
  }
}

/** `progress.step` kaliti → matn; notanish kalit xom chiqmaydi (domain.md). */
export function stepText(step: string | null | undefined, t: TFunction): string {
  const known: Record<string, MessageKey> = {
    queued: 'step.queued',
    step_analysing: 'step.step_analysing',
    step_reading: 'step.step_reading',
    step_planning: 'step.step_planning',
    step_writing: 'step.step_writing',
    step_reviewing: 'step.step_reviewing',
    step_drawing: 'step.step_drawing',
    rendering: 'step.rendering',
  }
  const key = step ? known[step] : undefined
  return t(key ?? 'step.unknown')
}
