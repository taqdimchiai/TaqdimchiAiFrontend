import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { libraryApi, type LibraryQuery } from '@/api/endpoints'
import { queryKeys } from '@/api/query-keys'
import type { DeckFormat, WebDeck, WebQueued } from '@/api/types'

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

/** restyle — taqdimotning bepul versiyasi (`WebQueued.deck_id`, #302), `/taqdimot/:id` da kuzatiladi. */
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

export const hasFormat = (deck: WebDeck | undefined, format: DeckFormat) =>
  deck?.formats.includes(format) ?? false

const PDF_POLL_MS = 3000
/** Shundan keyin kutish toʻxtaydi — PDF baribir Telegram chatiga keladi. */
const PDF_WAIT_MS = 3 * 60_000

/**
 * `POST /library/{id}/pdf` — PDF versiyaning alohida fayli (#302, #327): `GET /decks/{id}`
 * holati `done` boʻlib qoladi, tayyorligini faqat `WebDeck.formats` aytadi. Shuning uchun
 * buyurtmadan keyin `GET /library/{id}` 3 s da bir soʻraladi — `pdf` paydo boʻlguncha, uzogʻi 3 daqiqa.
 * `listed` — roʻyxatdagi qator; berilmasa (Tayyor ekrani) taqdimot oʻzi oʻqiladi.
 * `onArrive` — kutilgan PDF kelgan zahoti, bir marta (#357: fayl oʻzi yuklanadi).
 */
export function usePdfFile(deckId: string, listed?: WebDeck, onArrive?: () => void) {
  const queryClient = useQueryClient()
  const [since, setSince] = useState<number | null>(null)
  const query = useQuery({
    queryKey: queryKeys.library.deck(deckId),
    queryFn: async () => {
      const deck = await libraryApi.deck(deckId)
      // PDF keldi — roʻyxatdagi qatorlar ham yangilansin.
      if (since !== null && hasFormat(deck, 'pdf')) {
        void queryClient.invalidateQueries({ queryKey: queryKeys.library.lists() })
        // Kutish tugadi — keyingi soʻrovlar onArrive ni qayta chaqirmasin.
        setSince(null)
        onArrive?.()
      }
      return deck
    },
    enabled: since !== null || listed === undefined,
    refetchInterval: (q) =>
      since !== null && !hasFormat(q.state.data, 'pdf') && Date.now() - since < PDF_WAIT_MS
        ? PDF_POLL_MS
        : false,
  })
  const make = useMutation({
    mutationFn: () => libraryApi.pdf(deckId),
    onSuccess: (queued) => {
      if (queued.queued) setSince(Date.now())
      // PDF allaqachon bor — formats qayta oʻqilsin, yuklab olish tugmasi chiqadi.
      else if (queued.deck_id) {
        void queryClient.invalidateQueries({ queryKey: queryKeys.library.all() })
      }
    },
  })

  const ready = hasFormat(query.data, 'pdf') || hasFormat(listed, 'pdf')
  const waiting = since !== null && !ready
  const late = waiting && query.dataUpdatedAt - since >= PDF_WAIT_MS
  return {
    /** PDF fayli bor — `?format=pdf` bilan yuklab olinadi. */
    ready,
    /** Buyurtma qilingan, hali kelmagan. */
    making: waiting && !late,
    /** 3 daqiqada kelmadi — chatga keladi, kutish toʻxtadi. */
    late,
    make: make.mutate,
    pending: make.isPending,
  }
}

/** `GET /library/{id}/questions` — himoyaning ehtimoliy savollari; boshqasida boʻsh. */
export function useQuestions(deckId: string) {
  return useQuery({
    queryKey: queryKeys.library.questions(deckId),
    queryFn: () => libraryApi.questions(deckId),
    staleTime: Infinity,
  })
}

/** `POST /library/{id}/send` — tayyor faylni Telegram chatiga yana yuborish, bepul. Kesh oʻzgarmaydi. */
export function useResend(deckId: string) {
  return useMutation({ mutationFn: (format?: DeckFormat) => libraryApi.resend(deckId, format) })
}
