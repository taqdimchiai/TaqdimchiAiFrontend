import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { libraryApi, type LibraryQuery } from '@/api/endpoints'
import { queryKeys } from '@/api/query-keys'
import type { WebDeck, WebQueued } from '@/api/types'

/** Roʻyxatda hali tayyorlanayotgan taqdimot boʻlsa — banner jonli turishi uchun. */
const IN_PROGRESS_POLL_MS = 5000

/**
 * `GET /library` — `page` backendda 0 dan, `q` va `purposes` boʻyicha filtr.
 * `in_progress` boʻsh boʻlmasa roʻyxat 5 s da bir yangilanadi (tayyor boʻlgani pastga tushadi).
 */
export function useLibrary(query: LibraryQuery) {
  return useQuery({
    queryKey: queryKeys.library.list(query),
    queryFn: () => libraryApi.list(query),
    // Sahifa yoki filtr almashganda eski roʻyxat turadi — skeleton miltillamasin.
    placeholderData: keepPreviousData,
    refetchInterval: (q) => (q.state.data?.in_progress.length ? IN_PROGRESS_POLL_MS : false),
  })
}

/** Kutubxonadagi bitta taqdimot — roʻyxatdagi bilan bir xil shakl. */
export type LibraryDeck = WebDeck

/** `GET /library/{id}` — yashirilgan, hali tugamagan yoki begona boʻlsa 404. */
export function useLibraryDeck(deckId: string) {
  const query = useQuery({
    queryKey: queryKeys.library.deck(deckId),
    queryFn: () => libraryApi.deck(deckId),
  })
  return { query, deck: query.data }
}

/** `DELETE /library/{id}` — saytdan yashirish; roʻyxat qayta oʻqiladi. */
export function useRemoveDeck(deckId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: () => libraryApi.remove(deckId),
    onSuccess: () => {
      // Endi 404 — ochiq sahifa uni qayta soʻrab "Topilmadi" koʻrsatmasin.
      queryClient.removeQueries({ queryKey: queryKeys.library.deck(deckId) })
      return queryClient.invalidateQueries({ queryKey: queryKeys.library.lists() })
    },
  })
}

/** restyle / pdf — taqdimotning bepul versiyasi yoki fayli (`WebQueued.deck_id`, #302), `/taqdimot/:id` da kuzatiladi. */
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
