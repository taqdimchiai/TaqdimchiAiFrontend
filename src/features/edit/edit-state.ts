import type { DeckEdit, DeckTextView, EditablePicture, EditableText } from '@/api/types'
import { isProfileField, metaOf, type ProfileField, type TitleValues } from '@/lib/me'

/** Muqovada chiziladigan mavzu (`deck_edit_service.TOPIC_PATH`) — 1-slayd bilan birga. */
export const TOPIC_PATH = 'topic'

/** Kompyuterdagi "taxminiy koʻrinish" va mobil teginish uchun: `slides.3.…` → 3 (0 dan). */
export function slideIndexOf(path: string): number | null {
  if (path === TOPIC_PATH) return 0
  const match = /^slides\.(\d+)(\.|$)/.exec(path)
  return match ? Number(match[1]) : null
}

/** Slayd sarlavhasi — `slides.N.title`; qolgani "qatorlar". */
export const isTitlePath = (path: string) => /^slides\.\d+\.title$/.test(path)

export function splitSlide(texts: readonly EditableText[]) {
  return {
    title: texts.find((text) => isTitlePath(text.path)) ?? null,
    lines: texts.filter((text) => !isTitlePath(text.path)),
  }
}

/** `DeckTextView.fields` dan bizga maʼlum titul maydonlari, tartibi bilan. */
export const titleFieldsOf = (view: DeckTextView): ProfileField[] =>
  view.fields.filter(isProfileField)

export interface EditDraft {
  /** path → yozilgan matn (faqat tegilganlari). */
  texts: Record<string, string>
  /** path → tanlangan yangi rasm. */
  pictures: Record<string, EditablePicture>
  title: TitleValues
}

function originals(view: DeckTextView): Map<string, string> {
  const map = new Map<string, string>([[view.topic.path, view.topic.value]])
  for (const slide of view.slides) for (const text of slide.texts) map.set(text.path, text.value)
  return map
}

/** Asl matndan farq qiladigan satrlar (oxiridagi boʻshliqlar hisobga olinmaydi). */
export function changedTexts(view: DeckTextView, draft: EditDraft): Record<string, string> {
  const before = originals(view)
  const out: Record<string, string> = {}
  for (const [path, value] of Object.entries(draft.texts)) {
    const was = before.get(path)
    if (was !== undefined && value.trim() !== was.trim()) out[path] = value.trim()
  }
  return out
}

export function titleChanged(view: DeckTextView, draft: EditDraft, initial: TitleValues): boolean {
  return titleFieldsOf(view).some((field) => draft.title[field].trim() !== initial[field].trim())
}

/** Sarlavhadagi "N ta oʻzgarish": satrlar + rasmlar + titul (bitta). */
export function changeCount(view: DeckTextView, draft: EditDraft, initial: TitleValues): number {
  return (
    Object.keys(changedTexts(view, draft)).length +
    Object.keys(draft.pictures).length +
    (titleChanged(view, draft, initial) ? 1 : 0)
  )
}

/** Slaydda biror oʻzgarish bormi (mobil raqamli tugmalar, "Oʻzgartirildi" belgisi). */
export function slideChanged(
  index: number,
  view: DeckTextView,
  draft: EditDraft,
  initial: TitleValues,
): boolean {
  const paths = [...Object.keys(changedTexts(view, draft)), ...Object.keys(draft.pictures)]
  if (paths.some((path) => slideIndexOf(path) === index)) return true
  return index === 0 && titleChanged(view, draft, initial)
}

/** `PUT text` tanasi: profil — shu janr muqovasining maydonlari butunligicha (backend `replace`). */
export function buildEdit(view: DeckTextView, draft: EditDraft): DeckEdit {
  const pictures: DeckEdit['pictures'] = {}
  for (const [path, picture] of Object.entries(draft.pictures)) {
    if (picture.asset_id != null)
      pictures[path] = { asset_id: picture.asset_id, query: picture.query }
  }
  return {
    profile: metaOf(titleFieldsOf(view), draft.title),
    texts: changedTexts(view, draft),
    pictures,
  }
}
