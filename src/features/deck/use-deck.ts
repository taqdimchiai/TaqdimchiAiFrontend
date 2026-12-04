import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect, useRef, useState } from 'react'
import { decksApi } from '@/api/endpoints'
import { queryKeys } from '@/api/query-keys'
import type { WebApprove, WebGeneration, WebPlanSlide } from '@/api/types'
import { isSchoolLesson } from '@/lib/labels'

/**
 * Poll toʻxtaydigan holatlar (api.md "Kuzatiladigan"). `failed` yakuniy emas,
 * lekin oʻzi oʻzgarmaydi — `retry` dan keyin kuzatuv qayta yoqiladi.
 */
const SETTLED = new Set(['outline_ready', 'done', 'failed', 'cancelled'])
export const isSettled = (status: string | undefined) => status !== undefined && SETTLED.has(status)

const POLL_MS = 2000

/**
 * Dars ishlanmasi taqdimot yetkazilgandan keyin yoziladi (#359): `done` dan keyin ham
 * `has_lesson_plan` kelguncha shuncha kutiladi. Yozilmasa (xato) — tugma chiqmaydi.
 */
export const LESSON_PLAN_WAIT_MS = 120_000

/** Tayyor, maktab darsi, ishlanmasi hali kelmagan. */
export const awaitsLessonPlan = (deck: WebGeneration) =>
  deck.status === 'done' && isSchoolLesson(deck.purpose) && !deck.has_lesson_plan

/**
 * `GET /decks/{id}` — 2 s da bir, `SETTLED` gacha; dars taqdimoti esa ishlanmasi kelguncha
 * (`LESSON_PLAN_WAIT_MS` dan oshmay). Tab yashirin boʻlsa TanStack oʻzi toʻxtatadi.
 */
export function useDeck(deckId: string) {
  const doneAt = useRef<number | null>(null)
  return useQuery({
    queryKey: queryKeys.decks.detail(deckId),
    queryFn: () => decksApi.get(deckId),
    refetchInterval: (query) => {
      const deck = query.state.data
      if (!isSettled(deck?.status)) return POLL_MS
      if (!deck || !awaitsLessonPlan(deck)) return false
      doneAt.current ??= Date.now()
      return Date.now() - doneAt.current < LESSON_PLAN_WAIT_MS ? POLL_MS : false
    },
    staleTime: 0,
  })
}

/** Ishlanma hali kutilyaptimi — "Yozilmoqda…" koʻrinadi; `LESSON_PLAN_WAIT_MS` dan keyin yoʻqoladi. */
export function useLessonPlanWaiting(deck: WebGeneration) {
  const awaiting = awaitsLessonPlan(deck)
  const [gaveUp, setGaveUp] = useState(false)
  useEffect(() => {
    if (!awaiting) return
    const timer = setTimeout(() => setGaveUp(true), LESSON_PLAN_WAIT_MS)
    return () => clearTimeout(timer)
  }, [awaiting])
  return awaiting && !gaveUp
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

/** Reja ekranidagi tahrir — tasdiqlanmaydi; javob qayta hisoblangan `charge` bilan. */
export function useSavePlan(deckId: string) {
  return useDeckAction(deckId, (slides: WebPlanSlide[]) => decksApi.savePlan(deckId, slides))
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
