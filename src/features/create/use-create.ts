import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { catalogApi, decksApi, sourcesApi, topicsApi } from '@/api/endpoints'
import { queryKeys } from '@/api/query-keys'
import type { DeckLanguage, Purpose, WebDeckOrder, WebPricing } from '@/api/types'
import type { TFunction } from '@/i18n'

/** `api-docs.json` dagi `Purpose` enum tartibi bilan. */
export const PURPOSES: readonly Purpose[] = [
  'himoya_bmi',
  'himoya_kurs',
  'himoya_magistr',
  'amaliyot',
  'topshiriq',
  'dars_maktab',
  'dars_oliy',
  'ochiq_dars',
  'erkin',
]
const isPurpose = (key: string): key is Purpose => (PURPOSES as readonly string[]).includes(key)

/**
 * Janrlarning ekranga taʼsiri (backend `core/domain/purpose.py` aksi). Backend baribir
 * tekshiradi (`needs_document`); bu yerdagisi faqat qaysi formani koʻrsatishni tanlaydi.
 */
export const FROM_DOCUMENT: ReadonlySet<Purpose> = new Set([
  'himoya_bmi',
  'himoya_kurs',
  'himoya_magistr',
  'amaliyot',
])
export const DEFENCES: ReadonlySet<Purpose> = new Set([
  'himoya_bmi',
  'himoya_kurs',
  'himoya_magistr',
])
export const GRADED: ReadonlySet<Purpose> = new Set(['dars_maktab', 'ochiq_dars'])
export const GRADES = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11] as const

/** Taqdimot tillari: avval asosiylar (N_Til), qolgani "Boshqa tillar" ostida. */
export const MAIN_LANGUAGES: readonly DeckLanguage[] = ['uz', 'uz_cyrl', 'kaa', 'ru', 'en']
export const MORE_LANGUAGES: readonly DeckLanguage[] = [
  'uz_new',
  'tg',
  'kk',
  'ky',
  'tk',
  'tr',
  'de',
  'fr',
]

/** `GET /purposes` — `role` boʻyicha: oʻziniki + hammaniki; rol nomaʼlum boʻlsa hammasi. */
export function usePurposes() {
  return useQuery({
    queryKey: queryKeys.catalog.purposes(),
    queryFn: catalogApi.purposes,
    staleTime: Infinity,
    select: (data) =>
      data.purposes.flatMap(({ key, role }) => (isPurpose(key) ? [{ key, role }] : [])),
  })
}

export function usePricing() {
  return useQuery({
    queryKey: queryKeys.catalog.pricing(),
    queryFn: catalogApi.pricing,
    staleTime: 5 * 60_000,
  })
}

export interface SlideChoice {
  /** `WebDeckOrder.slide_count`: tier boʻlsa uning `min_slides`. */
  count: number
  max: number | null
  /** Taxminiy narx, soʻm. */
  price: number
}

/** `GET /pricing` → tanlov: tierlar boʻlsa — ular, aks holda bitta son (`count` × narx). */
export function slideChoices(pricing: WebPricing): SlideChoice[] {
  return pricing.tiers.map((tier) => ({
    count: tier.min_slides,
    max: tier.max_slides,
    price: tier.price,
  }))
}

export function choiceFor(pricing: WebPricing, count: number): SlideChoice {
  const tier = pricing.tiers.find((it) => count >= it.min_slides && count <= it.max_slides)
  if (tier) return { count: tier.min_slides, max: tier.max_slides, price: tier.price }
  const clamped = Math.min(Math.max(count, pricing.min_slide_count), pricing.max_slide_count)
  return { count: clamped, max: null, price: clamped * pricing.per_slide_price }
}

/** Chip va roʻyxatdagi matn: `10–14 slayd` yoki `12 slayd`. */
export function slidesLabel(choice: SlideChoice, t: TFunction): string {
  return choice.max
    ? t('create.slidesRange', { min: choice.count, max: choice.max })
    : t('create.slidesCount', { count: choice.count })
}

/** `POST /sources` — xom bayt. */
export function useUploadSource() {
  return useMutation({
    mutationFn: (file: File) => sourcesApi.upload(file, file.name),
  })
}

/** `POST /topics/check` — model chaqiruvi, sanaladi: faqat maydondan chiqqanda yoki yuborishda. */
export function useCheckTopic() {
  return useMutation({ mutationFn: (text: string) => topicsApi.check(text) })
}

/** `POST /decks` → javob `decks.detail(id)` ga (api.md "Mutatsiyalar"). */
export function useCreateDeck() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (order: WebDeckOrder) => decksApi.create(order),
    onSuccess: (deck) => queryClient.setQueryData(queryKeys.decks.detail(deck.id), deck),
  })
}
