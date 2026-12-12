import { useQuery } from '@tanstack/react-query'
import { assetUrl } from '@/api/client'
import { catalogApi } from '@/api/endpoints'
import { queryKeys } from '@/api/query-keys'
import { safeExternalUrl } from '@/lib/external-url'
import { isPurpose } from '@/lib/labels'

export interface GalleryTemplate {
  key: string
  /** Karta rasmi: titul slaydi (16:9); sahifalar boʻlmasa — keng rasm. */
  picture: string
  /** Katta koʻrinish: namuna taqdimot slaydma-slayd; sahifalar boʻlmasa — `[picture]`. */
  pages: string[]
}

export interface GalleryCategoryView {
  key: string
  templates: GalleryTemplate[]
}

/**
 * `GET /templates?purpose=` — janrga taklif qilinadigan shablonlar, turkum boʻyicha;
 * `purpose` siz — backend «erkin» janrining galereyasini beradi (ochiq galereya, `/dizaynlar`).
 * Rasmi yoʻq shablon backendda ham taklif qilinmaydi; bu yerda ham tashlanadi.
 */
export function useGallery(purpose?: string, grade?: number | null) {
  return useQuery({
    queryKey: queryKeys.catalog.templates(purpose, grade),
    queryFn: () => catalogApi.templates({ purpose, grade }),
    staleTime: 10 * 60_000,
    select: (data): GalleryCategoryView[] =>
      data.categories
        .map((category) => ({
          key: category.key,
          templates: category.templates.flatMap((key) => {
            const path = data.pictures[key]
            const wide = path ? assetUrl(path) : null
            if (!wide) return []
            const pages = (data.pages?.[key] ?? []).flatMap((page) => {
              const url = assetUrl(page)
              return url ? [url] : []
            })
            return [{ key, picture: pages[0] ?? wide, pages: pages.length ? pages : [wide] }]
          }),
        }))
        .filter((category) => category.templates.length > 0),
  })
}

/** Shablon kaliti — oʻzbekcha soʻz (`halqa`); nomi shu, bosh harf bilan. */
export function templateName(key: string): string {
  return key.charAt(0).toUpperCase() + key.slice(1).replace(/_/g, ' ')
}

/** `GET /pricing` — ochiq; narx sayt tomonidan hisoblanmaydi, faqat koʻrsatiladi. */
export function usePricing() {
  return useQuery({
    queryKey: queryKeys.catalog.pricing(),
    queryFn: catalogApi.pricing,
    staleTime: 5 * 60_000,
  })
}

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

export interface SupportContact {
  url: string
  /** `t.me/name` → `@name`; boshqa manzil — host. */
  label: string
}

/**
 * `GET /support` — ochiq: botning aloqa havolasi. `https:`/`tg:` boʻlmasa yoki
 * backend hech kimni nomlamasa — `null`, «Yordam» qatori yashiriladi.
 */
export function useSupport() {
  return useQuery({
    queryKey: queryKeys.catalog.support(),
    queryFn: catalogApi.support,
    staleTime: 60 * 60_000,
    select: (data): SupportContact | null => {
      const url = safeExternalUrl(data.url)
      if (!url) return null
      const parsed = new URL(url)
      const name = parsed.pathname.replace(/^\/+|\/+$/g, '')
      const label =
        parsed.hostname === 't.me' && /^[A-Za-z0-9_]{4,}$/.test(name) ? `@${name}` : parsed.hostname
      return { url, label: label || url }
    },
  })
}
