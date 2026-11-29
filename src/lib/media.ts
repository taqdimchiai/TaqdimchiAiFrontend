import { useSyncExternalStore } from 'react'

/** Tailwind `md` (768px) — kompyuter joylashuvi shundan boshlanadi. */
export const DESKTOP_QUERY = '(min-width: 48rem)'

/**
 * CSS media soʻrovi hozir mos keladimi. Faqat maʼlumot oqimi ikki xil boʻlganda
 * (masalan, telefonda "Yana yuklash", kompyuterda sahifalar) — koʻrinish uchun `md:` yetadi.
 * `matchMedia` yoʻq muhitda (jsdom) — telefon.
 */
export function useMediaQuery(query: string): boolean {
  return useSyncExternalStore(
    (onChange) => {
      if (typeof window.matchMedia !== 'function') return () => {}
      const list = window.matchMedia(query)
      list.addEventListener('change', onChange)
      return () => list.removeEventListener('change', onChange)
    },
    () => typeof window.matchMedia === 'function' && window.matchMedia(query).matches,
  )
}
