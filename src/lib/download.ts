import { libraryApi } from '@/api/endpoints'

/**
 * `GET /library/{id}/file` Bearer talab qiladi — `<a href>` ishlamaydi (api.md "Fayllar"):
 * `fetch` → `blob` → `Content-Disposition` dagi nom → brauzer saqlaydi.
 */
export async function downloadDeck(deckId: string, fallbackName: string): Promise<void> {
  const { blob, filename } = await libraryApi.file(deckId)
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
