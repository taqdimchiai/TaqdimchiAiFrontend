/**
 * Kirgandan keyin qaytish manzili `/kirish?keyin=…` da: Telegram'dan qaytganda
 * sahifa qayta yuklansa ham (router `state` yoʻqoladi) manzil saqlanadi.
 */
export const RETURN_PARAM = 'keyin'

export function loginUrl(path: string): string {
  const back = safeReturnPath(path)
  return back === '/' ? '/kirish' : `/kirish?${RETURN_PARAM}=${encodeURIComponent(back)}`
}

/**
 * Faqat shu saytdagi yoʻl: `/…`, lekin `//host` yoki `/\host` emas (ochiq yoʻnaltirish),
 * va `/kirish` ning oʻzi emas (aylanib qolmasin). Aks holda — bosh sahifa.
 */
export function safeReturnPath(value: string | null | undefined): string {
  if (!value || !value.startsWith('/') || /^\/[/\\]/.test(value)) return '/'
  if (value === '/kirish' || value.startsWith('/kirish?') || value.startsWith('/kirish/')) {
    return '/'
  }
  return value
}
