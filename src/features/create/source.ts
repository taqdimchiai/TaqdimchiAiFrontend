import { ApiError } from '@/api/errors'

export interface Source {
  id: string
  name: string
  /** Backend fayldan olgan sarlavha — mavzu uchun boshlangʻich qiymat. */
  title: string
}

/** N_FaylXato turlari: format (biz koʻrdik), oʻqilmadi (415), juda katta (413), boshqa xato. */
export type SourceProblem =
  | { name: string; kind: 'format' | 'unreadable' | 'tooBig' }
  | { name: string; kind: 'other'; error: unknown }

export const ACCEPT =
  '.docx,.pdf,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document'

export function isAcceptedFile(name: string): boolean {
  return /\.(docx|pdf)$/i.test(name)
}

export function problemOf(name: string, error: unknown): SourceProblem {
  if (error instanceof ApiError) {
    if (error.refusal === 'unreadable_document') return { name, kind: 'unreadable' }
    if (error.status === 413) return { name, kind: 'tooBig' }
  }
  return { name, kind: 'other', error }
}
