/**
 * Tashqi havola (`bot_url`, `checkout_url`, referal) faqat `https:` yoki `tg:`
 * boʻlsa ochiladi (`.claude/rules/security.md`). Boshqasi — `null`.
 */
export function safeExternalUrl(url: string | null | undefined): string | null {
  if (!url) return null
  try {
    const parsed = new URL(url)
    return parsed.protocol === 'https:' || parsed.protocol === 'tg:' ? parsed.href : null
  } catch {
    return null
  }
}
