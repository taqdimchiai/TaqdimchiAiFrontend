/**
 * Deploydan keyin ochiq qolgan sahifa (Trello #342).
 *
 * CI buildga `VITE_APP_VERSION` (commit sha) beradi: u kodda ham, `version.json`
 * da ham bir xil. Server boshqa versiyani bersa, foydalanuvchi keyingi sahifaga
 * oʻtganda jim yangilanamiz — yozib turgan formasi ustida emas. Devʼda versiya
 * yoʻq, kuzatuv oʻchiq.
 */

export const APP_VERSION = import.meta.env.VITE_APP_VERSION || null

const VERSION_URL = `${import.meta.env.BASE_URL}version.json`
const CHECK_EVERY_MS = 10 * 60_000
/** Tab qayta ochilganda bundan tez-tez tekshirmaymiz. */
const RECHECK_ON_VISIBLE_MS = 60_000
/** Shu versiya uchun bu tab allaqachon yangilangan: ikkinchi marta yangilanmaydi. */
const UPDATED_TO_KEY = 'taqdimchi.updatedTo'
const CHUNK_RELOAD_KEY = 'taqdimchi.chunkReloadAt'
/** Yangilanish yordam bermagan chunk xatosi siklga aylanmasin. */
const CHUNK_RELOAD_GUARD_MS = 30_000

type Reload = () => void

const reloadPage: Reload = () => window.location.reload()

/** Serverdagi versiya; javob yoʻq yoki notoʻgʻri boʻlsa — `null` (hech narsa qilinmaydi). */
export async function fetchServedVersion(fetchFn: typeof fetch = fetch): Promise<string | null> {
  try {
    const res = await fetchFn(VERSION_URL, { cache: 'no-store' })
    if (!res.ok) return null
    const body: unknown = await res.json()
    if (typeof body !== 'object' || body === null || !('version' in body)) return null
    return typeof body.version === 'string' && body.version ? body.version : null
  } catch {
    return null
  }
}

/**
 * Eski build chunkʼi serverda topilmasa (`vite:preloadError`) — bir marta yangilanamiz,
 * yangi `index.html` yangi chunkʼlarni beradi. Yana takrorlansa, xato oʻz yoʻlida chiqadi.
 */
export function reloadOnStaleChunk(reload: Reload = reloadPage, now: () => number = Date.now) {
  const onError = (event: Event) => {
    try {
      const last = Number(sessionStorage.getItem(CHUNK_RELOAD_KEY)) || 0
      if (now() - last < CHUNK_RELOAD_GUARD_MS) return
      sessionStorage.setItem(CHUNK_RELOAD_KEY, String(now()))
    } catch {
      // Storage yoʻq — sikldan saqlay olmaymiz, yangilanmaymiz.
      return
    }
    event.preventDefault()
    reload()
  }
  window.addEventListener('vite:preloadError', onError)
  return () => window.removeEventListener('vite:preloadError', onError)
}

interface RouterLike {
  state: { location: { pathname: string } }
  subscribe(listener: (state: { location: { pathname: string } }) => void): () => void
}

interface WatchOptions {
  current?: string | null
  fetchVersion?: () => Promise<string | null>
  reload?: Reload
  everyMs?: number
}

/** Yangi versiya chiqqanini kuzatadi va keyingi sahifa almashinuvida yangilaydi. */
export function watchForUpdates(
  router: RouterLike,
  {
    current = APP_VERSION,
    fetchVersion = fetchServedVersion,
    reload = reloadPage,
    everyMs = CHECK_EVERY_MS,
  }: WatchOptions = {},
): () => void {
  if (!current) return () => {}

  let served: string | null = null
  let lastCheck = Date.now()

  const check = async () => {
    if (document.visibilityState === 'hidden') return
    lastCheck = Date.now()
    const version = await fetchVersion()
    if (version && version !== current) served = version
  }

  const onVisible = () => {
    if (document.visibilityState === 'visible' && Date.now() - lastCheck > RECHECK_ON_VISIBLE_MS) {
      void check()
    }
  }

  const timer = window.setInterval(() => void check(), everyMs)
  document.addEventListener('visibilitychange', onVisible)

  let path = router.state.location.pathname
  const unsubscribe = router.subscribe((state) => {
    const next = state.location.pathname
    if (next === path) return
    path = next
    if (!served) return
    try {
      // Yangilangandan keyin ham eski build kelsa (masalan, oraliq kesh), shu
      // versiya uchun qayta-qayta yangilanmaymiz.
      if (sessionStorage.getItem(UPDATED_TO_KEY) === served) return
      sessionStorage.setItem(UPDATED_TO_KEY, served)
    } catch {
      return
    }
    reload()
  })

  return () => {
    window.clearInterval(timer)
    document.removeEventListener('visibilitychange', onVisible)
    unsubscribe()
  }
}
