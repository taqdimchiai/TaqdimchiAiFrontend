import type { WebTokens } from './types'

/**
 * Tokenlar shu yerda va faqat shu yerda (`.claude/rules/security.md`).
 *
 * - Access token — **faqat xotirada**: XSS uni saqlovdan oʻqiy olmasin.
 * - Refresh token backenddan body'da keladi (cookie emas), shuning uchun
 *   sahifa yangilanganda sessiya tiklanishi uchun `localStorage` da, bitta kalit ostida.
 */
const REFRESH_KEY = 'taqdimchi.refresh'

/**
 * `restoring` — refresh token bor, access hali olinmagan (ilova ochilishi).
 * `expired` — ishlab turgan sessiyani backend rad etdi: sahifa joyida qoladi,
 * ustida «Qayta kiring» oynasi (N_GenXato «sessiya»).
 */
export type SessionStatus = 'restoring' | 'signed-in' | 'signed-out' | 'expired'

let accessToken: string | null = null
/** `Date.now()` shkalasida access tugaydigan payt. */
let accessExpiresAt = 0
let status: SessionStatus = readRefresh() ? 'restoring' : 'signed-out'

const listeners = new Set<() => void>()
const emit = () => listeners.forEach((listener) => listener())

function readRefresh(): string | null {
  try {
    return localStorage.getItem(REFRESH_KEY)
  } catch {
    return null
  }
}

function writeRefresh(token: string | null) {
  try {
    if (token) localStorage.setItem(REFRESH_KEY, token)
    else localStorage.removeItem(REFRESH_KEY)
  } catch {
    // Saqlov yopiq: sessiya shu tab yopilguncha yashaydi.
  }
}

export const tokenStore = {
  getAccess: () => accessToken,
  getRefresh: readRefresh,
  getStatus: () => status,

  /** Access tugashiga `marginMs` dan kam qoldimi (yoki umuman yoʻqmi). */
  accessExpiresWithin(marginMs: number): boolean {
    return !accessToken || Date.now() + marginMs >= accessExpiresAt
  },

  set(tokens: WebTokens) {
    accessToken = tokens.access_token
    accessExpiresAt = Date.now() + tokens.expires_in * 1000
    writeRefresh(tokens.refresh_token)
    status = 'signed-in'
    emit()
  },

  clear() {
    accessToken = null
    accessExpiresAt = 0
    writeRefresh(null)
    status = 'signed-out'
    emit()
  },

  /**
   * Refresh rad etildi. Kirgan foydalanuvchi uchun — `expired` (yozganlari ekranda
   * qoladi); ilova ochilayotgan boʻlsa — oddiy `signed-out`. `expired` dan keyingi
   * 401 lar uni `signed-out` ga tushirmaydi: oyna qayta kirishgacha turadi.
   */
  end() {
    if (status !== 'signed-in' && status !== 'expired') {
      tokenStore.clear()
      return
    }
    accessToken = null
    accessExpiresAt = 0
    writeRefresh(null)
    if (status === 'expired') return
    status = 'expired'
    emit()
  },

  subscribe(listener: () => void) {
    listeners.add(listener)
    return () => {
      listeners.delete(listener)
    }
  },
}

// Boshqa tabda chiqildi — bu yerda ham chiqamiz. Boshqa tab tokenni
// yangilagan boʻlsa, eski access shu yerda tugaguncha ishlaydi, keyin refresh yangisini oladi.
if (typeof window !== 'undefined') {
  window.addEventListener('storage', (event) => {
    if (event.key === REFRESH_KEY && event.newValue === null && status !== 'signed-out') {
      accessToken = null
      accessExpiresAt = 0
      status = 'signed-out'
      emit()
    }
  })
}
