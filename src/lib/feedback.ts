import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { catalogApi, libraryApi } from '@/api/endpoints'
import { queryKeys } from '@/api/query-keys'
import type { FeedbackReason, WebFeedback } from '@/api/types'
import type { MessageKey } from '@/i18n'

/** `WebFeedback.reasons` enum (`api-docs.json`) — tartibi W_Fikr dagidek. */
export const FEEDBACK_REASONS: readonly FeedbackReason[] = [
  'design',
  'text',
  'facts',
  'spelling',
  'images',
  'slides',
  'title',
  'other',
]

export const isFeedbackReason = (key: string): key is FeedbackReason =>
  (FEEDBACK_REASONS as readonly string[]).includes(key)

export const reasonLabel = (reason: FeedbackReason): MessageKey => `feedback.reason.${reason}`

/** Backend `MAX_COMMENT_LENGTH`. */
export const FEEDBACK_COMMENT_MAX = 1000

/** 1–4 — nima yetmagani soʻraladi; 5 sabab saqlamaydi. */
export const asksReasons = (score: number) => score >= 1 && score <= 4

/** `GET /library/{id}/feedback` — hali baholanmagan boʻlsa `null`. */
export function useFeedback(deckId: string) {
  return useQuery({
    queryKey: queryKeys.library.feedback(deckId),
    queryFn: () => libraryApi.feedback(deckId),
  })
}

/** `GET /feedback/reasons` — bizga notanish kalit tashlanadi (xom chiqmasin). */
export function useFeedbackReasons() {
  return useQuery({
    queryKey: queryKeys.catalog.feedbackReasons(),
    queryFn: catalogApi.feedbackReasons,
    select: (data) => data.reasons.filter(isFeedbackReason),
    staleTime: Infinity,
  })
}

/**
 * `PUT /library/{id}/feedback` — butunligicha yuboriladi (sabablar almashtiriladi).
 * Javob `library.feedback(id)` ga yoziladi; ketma-ket bosishlar navbat bilan (`scope`).
 */
export function useSaveFeedback(deckId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (feedback: WebFeedback) => libraryApi.saveFeedback(deckId, feedback),
    scope: { id: `feedback-${deckId}` },
    onSuccess: (view) => queryClient.setQueryData(queryKeys.library.feedback(deckId), view),
  })
}
