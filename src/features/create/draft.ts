import type { DeckLanguage, Density, Purpose } from '@/api/types'
import { isPurpose } from '@/lib/labels'
import { MAIN_LANGUAGES, MORE_LANGUAGES } from './use-create'

/**
 * Tugallanmagan buyurtma (N_Yaratish «qoralama»): sahifa yopilsa ham javoblar qoladi.
 * Fayl saqlanmaydi — `source_id` eskirgan boʻlishi mumkin, himoyada fayl qayta soʻraladi.
 */
export interface CreateDraft {
  purpose: Purpose | null
  topic: string
  grade: number | null
  slideCount: number | null
  language: DeckLanguage | null
  density: Density | null
  aiImages: boolean
}

const key = (userId: number) => `taqdimchi.createDraft.${userId}`

export const EMPTY_DRAFT: CreateDraft = {
  purpose: null,
  topic: '',
  grade: null,
  slideCount: null,
  language: null,
  density: null,
  aiImages: false,
}

const DENSITIES: readonly string[] = ['qisqa', 'orta', 'batafsil']
const LANGUAGES: readonly DeckLanguage[] = [...MAIN_LANGUAGES, ...MORE_LANGUAGES]

/** Saqlangan qoralama yoki `null`; buzilgan yozuv eʼtiborsiz. */
export function loadDraft(userId: number): CreateDraft | null {
  try {
    const raw = localStorage.getItem(key(userId))
    if (!raw) return null
    const data = JSON.parse(raw) as Record<string, unknown>
    const num = (value: unknown) =>
      typeof value === 'number' && Number.isInteger(value) ? value : null
    const draft: CreateDraft = {
      purpose: typeof data.purpose === 'string' && isPurpose(data.purpose) ? data.purpose : null,
      topic: typeof data.topic === 'string' ? data.topic.slice(0, 300) : '',
      grade: num(data.grade),
      slideCount: num(data.slideCount),
      language: LANGUAGES.find((it) => it === data.language) ?? null,
      density:
        typeof data.density === 'string' && DENSITIES.includes(data.density)
          ? (data.density as Density)
          : null,
      aiImages: data.aiImages === true,
    }
    return hasAnswers(draft) ? draft : null
  } catch {
    return null
  }
}

export function saveDraft(userId: number, draft: CreateDraft) {
  try {
    if (hasAnswers(draft)) localStorage.setItem(key(userId), JSON.stringify(draft))
    else localStorage.removeItem(key(userId))
  } catch {
    // Xotira toʻla yoki oʻchirilgan — qoralamasiz ishlayveradi.
  }
}

export function clearDraft(userId: number) {
  try {
    localStorage.removeItem(key(userId))
  } catch {
    // yuqoridagidek
  }
}

function hasAnswers(draft: CreateDraft): boolean {
  return draft.purpose !== null || draft.topic.trim() !== ''
}
