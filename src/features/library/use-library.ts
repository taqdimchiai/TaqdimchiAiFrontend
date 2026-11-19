import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { decksApi, libraryApi } from '@/api/endpoints'
import { queryKeys } from '@/api/query-keys'
import type { WebLibrary, WebQueued } from '@/api/types'

/** `GET /library?page=` — `page` backendda 0 dan (`library_service.library_page`). */
export function useLibrary(page: number) {
  return useQuery({
    queryKey: queryKeys.library.list(page),
    queryFn: () => libraryApi.list(page),
    // Sahifa almashganda eski roʻyxat turadi — skeleton miltillamasin.
    placeholderData: keepPreviousData,
  })
}

/**
 * Bitta taqdimot. Alohida `GET /library/{id}` yoʻq: asosi — `GET /decks/{id}`
 * (mavzu, janr, til, slayd, shablon, sana); `hand_edited` va `output_format`
 * faqat roʻyxatdan keladi — keshda boʻlsa olinadi, boʻlmasa `null`.
 */
export interface LibraryDeck {
  id: string
  topic: string
  purpose: string
  language: string
  slide_count: number
  template: string
  created_at: string
  hand_edited: boolean
  output_format: string | null
}

export function useLibraryDeck(deckId: string) {
  const queryClient = useQueryClient()
  const query = useQuery({
    queryKey: queryKeys.decks.detail(deckId),
    queryFn: () => decksApi.get(deckId),
  })
  const listed = queryClient
    .getQueriesData<WebLibrary>({ queryKey: queryKeys.library.lists() })
    .flatMap(([, data]) => data?.decks ?? [])
    .find((deck) => deck.id === deckId)
  const generation = query.data
  const deck: LibraryDeck | undefined = generation && {
    id: generation.id,
    topic: generation.topic,
    purpose: generation.purpose,
    language: generation.language,
    slide_count: generation.slide_count,
    template: generation.template,
    created_at: generation.created_at,
    hand_edited: listed?.hand_edited ?? false,
    output_format: listed?.output_format ?? null,
  }
  return { query, deck, status: generation?.status }
}

/** `DELETE /library/{id}` — saytdan yashirish; roʻyxat qayta oʻqiladi. */
export function useRemoveDeck(deckId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: () => libraryApi.remove(deckId),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.library.all() }),
  })
}

/** restyle / pdf — yangi bepul taqdimot (`WebQueued.deck_id`), `/taqdimot/:id` da kuzatiladi. */
function useVariant<Args>(run: (args: Args) => Promise<WebQueued>) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: run,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.library.all() }),
  })
}

export function useRestyle(deckId: string) {
  return useVariant((template: string) => libraryApi.restyle(deckId, template))
}

export function usePdf(deckId: string) {
  return useVariant(() => libraryApi.pdf(deckId))
}

/** `GET /library/{id}/questions` — himoyaning ehtimoliy savollari; boshqasida boʻsh. */
export function useQuestions(deckId: string) {
  return useQuery({
    queryKey: queryKeys.library.questions(deckId),
    queryFn: () => libraryApi.questions(deckId),
    staleTime: Infinity,
  })
}
