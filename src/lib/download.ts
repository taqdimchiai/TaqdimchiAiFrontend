import { libraryApi } from '@/api/endpoints'
import type { DeckFormat } from '@/api/types'

/**
 * `GET /library/{id}/file` Bearer talab qiladi — `<a href>` ishlamaydi (api.md "Fayllar"):
 * `fetch` → `blob` → `Content-Disposition` dagi nom → brauzer saqlaydi.
 * `format` berilmasa — backend .pptx ni beradi (#327).
 */
export async function downloadDeck(
  deckId: string,
  fallbackName: string,
  format?: DeckFormat,
): Promise<void> {
  const { blob, filename } = await libraryApi.file(deckId, format)
  const url = URL.createObjectURL(blob)
  try {
    const link = document.createElement('a')
    link.href = url
    link.download = filename ?? fallbackName
    document.body.append(link)
    link.click()
    link.remove()
  } finally {
    // Brauzer yuklashni boshlab olgach boʻshatamiz.
    setTimeout(() => URL.revokeObjectURL(url), 10_000)
  }
}
