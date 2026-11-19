import type { MessageKey, TFunction } from '@/i18n'
import type { HTTPValidationError } from './types'

/** Backend `detail` da qaytaradigan rad kalitlari (`app/web/deps.py` `_REFUSED`). */
export const REFUSALS = [
  'no_funds',
  'busy',
  'wrong_state',
  'not_subscribed',
  'needs_document',
  'bad_request',
  'not_found',
  'queue_down',
  'topup_unavailable',
  'gateway_error',
  'unreadable_document',
  'unreadable_picture',
  'no_picture_store',
] as const

export type Refusal = (typeof REFUSALS)[number]

const isRefusal = (value: unknown): value is Refusal =>
  typeof value === 'string' && (REFUSALS as readonly string[]).includes(value)

/**
 * Muvaffaqiyatsiz HTTP javobi. `detail` uch shaklda keladi va shu yerda ajratiladi:
 * kalit (`refusal`), FastAPI validatsiyasi (`fieldErrors`), matn tahriri rad javobi (`path`).
 */
export class ApiError extends Error {
  readonly status: number
  readonly body: unknown

  constructor(status: number, message: string, body: unknown) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.body = body
  }

  private get detail(): unknown {
    return this.body && typeof this.body === 'object' && 'detail' in this.body
      ? this.body.detail
      : undefined
  }

  /** Maʼlum rad kaliti (`no_funds`, `busy` …) yoki `null`. */
  get refusal(): Refusal | null {
    return isRefusal(this.detail) ? this.detail : null
  }

  /** 422 validatsiya: `maydon.yoʻli` → xabar (birinchisi). */
  get fieldErrors(): Record<string, string> {
    const detail = (this.body as HTTPValidationError | null)?.detail
    if (this.status !== 422 || !Array.isArray(detail)) return {}
    const out: Record<string, string> = {}
    for (const item of detail) {
      const field = item.loc.filter((part) => part !== 'body' && part !== 'query').join('.')
      if (field && !(field in out)) out[field] = item.msg
    }
    return out
  }

  /** Matn tahriri rad etgan joy (`detail: {path}`) yoki `null`. */
  get path(): string | null {
    const detail = this.detail
    if (detail && typeof detail === 'object' && 'path' in detail) {
      return typeof detail.path === 'string' ? detail.path : null
    }
    return null
  }
}

/** `fetch` umuman javob olmadi (internet yoʻq, server oʻchiq). */
export class NetworkError extends Error {
  constructor(cause: unknown) {
    super('Network request failed', { cause })
    this.name = 'NetworkError'
  }
}

/** Xatoni foydalanuvchi tilidagi matnga aylantiradi. Xom `error.message` UI'ga chiqmaydi. */
export function errorMessage(error: unknown, t: TFunction): string {
  if (error instanceof NetworkError) return t('error.network')
  if (!(error instanceof ApiError)) return t('error.generic')

  const refusal = error.refusal
  if (refusal) return t(`refusal.${refusal}` satisfies MessageKey)
  if (error.status === 429) return t('error.tooFast')
  if (error.path) return t('error.textPath')
  if (Object.keys(error.fieldErrors).length > 0) return t('error.validation')
  return t('error.generic')
}
