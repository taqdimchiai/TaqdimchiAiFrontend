import { ApiError, NetworkError } from './errors'
import { tokenStore } from './token-store'
import type { WebTokens } from './types'

/** Prod: `VITE_API_BASE` (boʻsh — shu origin). Dev: Vite `/api` ni proxy qiladi. */
const BASE_URL = `${(import.meta.env.VITE_API_BASE ?? '').replace(/\/$/, '')}/api/v1`

/** Access tugashiga shuncha qolganda oldindan yangilanadi. */
const REFRESH_MARGIN_MS = 60_000

export type QueryParams = Record<
  string,
  string | number | boolean | readonly string[] | null | undefined
>

export interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE'
  params?: QueryParams
  /** JSON; `Blob`/`ArrayBuffer` — xom bayt (`application/octet-stream`). */
  body?: unknown
  /** `false` — ochiq yoʻl: Bearer qoʻyilmaydi, 401 da refresh yoʻq. */
  auth?: boolean
  signal?: AbortSignal
}

/** `undefined`, `null` va boʻsh satr querydan tushib qoladi. */
/**
 * Backend javobidagi toʻliq yoʻl (`/api/v1/templates/x.jpg?v=…`) → `<img src>`.
 * Faqat shu backend ostidagi yoʻl; boshqa narsa (tashqi URL) — `null`.
 */
export function assetUrl(path: string): string | null {
  if (!path.startsWith('/api/v1/')) return null
  return `${BASE_URL.slice(0, -'/api/v1'.length)}${path}`
}

export function buildUrl(path: string, params?: QueryParams): string {
  const url = `${BASE_URL}${path}`
  if (!params) return url
  const search = new URLSearchParams()
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === '') continue
    // Roʻyxat — takroriy parametr (`purpose=a&purpose=b`): FastAPI `list[str]` shunday oʻqiydi.
    if (typeof value === 'object') value.forEach((item) => search.append(key, item))
    else search.set(key, String(value))
  }
  const query = search.toString()
  return query ? `${url}?${query}` : url
}

async function parseBody(response: Response): Promise<unknown> {
  if (response.status === 204) return null
  const text = await response.text()
  if (!text) return null
  try {
    return JSON.parse(text)
  } catch {
    return text
  }
}

/**
 * Bitta refresh bir vaqtda: parallel 401 lar shu bitta promise'ni kutadi —
 * aks holda har biri refresh tokenni aylantirib, qolganlarini yaroqsiz qiladi.
 */
let refreshInFlight: Promise<boolean> | null = null

/** Backend tokenni rad etgan javoblar; qolgan xatolar vaqtinchalik deb olinadi. */
const REFRESH_REFUSED = new Set([400, 401, 403, 422])

export function refreshSession(): Promise<boolean> {
  // Token yoʻq boʻlsa promise yaratilmaydi: aks holda `finally` qiymat berilishidan
  // oldin ishlab, tugagan promise `refreshInFlight` da qolib ketadi.
  const refreshToken = tokenStore.getRefresh()
  if (!refreshToken) {
    tokenStore.end()
    return Promise.resolve(false)
  }
  refreshInFlight ??= (async () => {
    try {
      const response = await fetch(buildUrl('/auth/refresh'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ refresh_token: refreshToken }),
      })
      if (REFRESH_REFUSED.has(response.status)) {
        // Token rad etildi — sessiya tugadi (kirgan boʻlsa — «Qayta kiring» oynasi).
        tokenStore.end()
        return false
      }
      // 5xx/429 — server vaqtincha javob bermadi (deploy, qayta ishga tushish):
      // refresh token saqlanadi, aks holda hamma foydalanuvchi chiqib ketadi.
      if (!response.ok) return false
      tokenStore.set((await response.json()) as WebTokens)
      return true
    } catch {
      // Internet yoʻq: refresh tokenni oʻchirmaymiz — aloqa qaytsa sessiya tiklanadi.
      return false
    } finally {
      refreshInFlight = null
    }
  })()
  return refreshInFlight
}

async function send(path: string, options: RequestOptions): Promise<Response> {
  const headers: Record<string, string> = { Accept: 'application/json' }
  const auth = options.auth ?? true
  const token = auth ? tokenStore.getAccess() : null
  if (token) headers.Authorization = `Bearer ${token}`

  const init: RequestInit = {
    method: options.method ?? 'GET',
    headers,
    signal: options.signal ?? null,
  }
  if (options.body instanceof Blob || options.body instanceof ArrayBuffer) {
    headers['Content-Type'] = 'application/octet-stream'
    init.body = options.body
  } else if (options.body !== undefined) {
    headers['Content-Type'] = 'application/json'
    init.body = JSON.stringify(options.body)
  }

  try {
    return await fetch(buildUrl(path, options.params), init)
  } catch (cause) {
    if (cause instanceof DOMException && cause.name === 'AbortError') throw cause
    throw new NetworkError(cause)
  }
}

/** Himoyalangan soʻrov: access tugayotgan boʻlsa oldindan, 401 da — bir marta refresh va qayta urinish. */
async function sendAuthed(path: string, options: RequestOptions): Promise<Response> {
  if ((options.auth ?? true) === false) return send(path, options)

  if (tokenStore.getRefresh() && tokenStore.accessExpiresWithin(REFRESH_MARGIN_MS)) {
    await refreshSession()
  }
  const response = await send(path, options)
  if (response.status !== 401) return response

  // Rad etilsa `refreshSession` sessiyani oʻzi tugatadi; vaqtinchalik xatoda
  // token saqlanadi va soʻrov 401 bilan qaytadi — keyingi urinish qayta refresh qiladi.
  if (!(await refreshSession())) return response
  return send(path, options)
}

export async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const response = await sendAuthed(path, options)
  const body = await parseBody(response)
  if (!response.ok) {
    throw new ApiError(response.status, `${options.method ?? 'GET'} ${path}`, body)
  }
  return body as T
}

export interface DownloadedFile {
  blob: Blob
  /** `Content-Disposition` dan; boʻlmasa `null`. */
  filename: string | null
}

/** RFC 6266: avval `filename*=UTF-8''…` (kirill/lotin nom), keyin ASCII `filename`. */
export function filenameFrom(disposition: string | null): string | null {
  if (!disposition) return null
  const encoded = /filename\*=UTF-8''([^;]+)/i.exec(disposition)?.[1]
  if (encoded) {
    try {
      return decodeURIComponent(encoded)
    } catch {
      // Buzilgan kodlash — ASCII nomga tushamiz.
    }
  }
  return /filename="?([^";]+)"?/i.exec(disposition)?.[1] ?? null
}

/** Binar javob (pptx/pdf). Bearer kerak boʻlgani uchun `<a href>` emas, shu. */
export async function requestFile(path: string, signal?: AbortSignal): Promise<DownloadedFile> {
  const response = await sendAuthed(path, { signal })
  if (!response.ok) {
    throw new ApiError(response.status, `GET ${path}`, await parseBody(response))
  }
  return {
    blob: await response.blob(),
    filename: filenameFrom(response.headers.get('Content-Disposition')),
  }
}
