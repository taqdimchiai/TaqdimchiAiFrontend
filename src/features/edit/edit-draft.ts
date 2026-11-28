import type { DeckTextView, EditablePicture } from '@/api/types'
import { PROFILE_FIELDS, type TitleValues } from '@/lib/me'
import type { EditDraft } from './edit-state'

/**
 * N_Tahrir «qoralama saqlandi»: saqlanmagan tahrir sahifa yopilsa ham qoladi.
 * Har taqdimotga bitta yozuv; tiklashda faqat shu taqdimotda bor yoʻllar olinadi.
 */
const key = (deckId: string) => `taqdimchi.editDraft.${deckId}`

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

/** Saqlangan qoralama `initial` titul ustiga qoʻyilgan holda, yoki `null`. */
export function loadEditDraft(
  deckId: string,
  view: DeckTextView,
  initial: TitleValues,
): EditDraft | null {
  try {
    const raw = localStorage.getItem(key(deckId))
    if (!raw) return null
    const data: unknown = JSON.parse(raw)
    if (!isRecord(data)) return null

    const textPaths = new Set([view.topic.path])
    for (const slide of view.slides) for (const text of slide.texts) textPaths.add(text.path)
    const texts: Record<string, string> = {}
    if (isRecord(data.texts)) {
      for (const [path, value] of Object.entries(data.texts)) {
        if (textPaths.has(path) && typeof value === 'string') texts[path] = value
      }
    }

    const known = new Map((view.pictures ?? []).map((picture) => [picture.path, picture]))
    const pictures: Record<string, EditablePicture> = {}
    if (isRecord(data.pictures)) {
      for (const [path, value] of Object.entries(data.pictures)) {
        const base = known.get(path)
        if (!base || !isRecord(value) || typeof value.asset_id !== 'number') continue
        pictures[path] = {
          ...base,
          asset_id: value.asset_id,
          url: typeof value.url === 'string' ? value.url : null,
          credit: typeof value.credit === 'string' ? value.credit : null,
        }
      }
    }

    const title = { ...initial }
    if (isRecord(data.title)) {
      for (const field of PROFILE_FIELDS) {
        const value = data.title[field]
        if (typeof value === 'string') title[field] = value
      }
    }
    return { texts, pictures, title }
  } catch {
    return null
  }
}

export function saveEditDraft(deckId: string, draft: EditDraft) {
  try {
    localStorage.setItem(key(deckId), JSON.stringify(draft))
  } catch {
    // Xotira toʻla yoki oʻchirilgan — qoralamasiz ishlayveradi.
  }
}

export function clearEditDraft(deckId: string) {
  try {
    localStorage.removeItem(key(deckId))
  } catch {
    // yuqoridagidek
  }
}
