import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { libraryApi } from '@/api/endpoints'
import { queryKeys } from '@/api/query-keys'
import type { DeckEdit, PictureSearch } from '@/api/types'

/** `GET /library/{id}/text` — tahrirlanadigan satrlar, rasmlar va titul varagʻi. */
export function useDeckText(deckId: string) {
  return useQuery({
    queryKey: queryKeys.library.text(deckId),
    queryFn: () => libraryApi.text(deckId),
    // Tahrir paytida qayta oʻqilsa, yozilgan matn ostidan asl qiymatlar almashib qoladi.
    staleTime: Infinity,
    refetchOnWindowFocus: false,
  })
}

/**
 * `PUT /library/{id}/text` — taqdimotning yangi bepul versiyasi (`WebQueued.deck_id`, #302).
 * Titul varagʻi profil boʻlib saqlanadi, shuning uchun `me` ham qayta oʻqiladi.
 */
export function useSaveText(deckId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (edit: DeckEdit) => libraryApi.saveText(deckId, edit),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.library.all() })
      void queryClient.invalidateQueries({ queryKey: queryKeys.me.detail() })
    },
  })
}

/** `POST /library/{id}/pictures` — bitta blok uchun boshqa rasm (taklif, saqlanmaydi). */
export function useFindPicture(deckId: string) {
  return useMutation({
    mutationFn: (search: PictureSearch) => libraryApi.findPicture(deckId, search),
  })
}

/** `POST /library/{id}/pictures/upload?path=` — oʻz rasmi, xom bayt. */
export function useUploadPicture(deckId: string) {
  return useMutation({
    mutationFn: ({ path, file }: { path: string; file: Blob }) =>
      libraryApi.uploadPicture(deckId, path, file),
  })
}
