/**
 * `api-docs.json` (`/api/v1`) sxemalari. Nomlar backend bilan bir xil.
 * Qoʻlda oʻylab topilmaydi: sxema oʻzgarsa `/sync-api` shu faylni moslaydi.
 * Javobda `required` boʻlmagan maydon `?` — backend standart qiymat bilan
 * yuborsa ham, kontrakt uni kafolatlamaydi.
 */

// ---------- umumiy ----------

/** `WebDeckOrder.density`, `WebApprove.density`. */
export type Density = 'qisqa' | 'orta' | 'batafsil'

/** `WebDeckOrder.purpose` — taqdimot janri. */
export type Purpose =
  | 'himoya_bmi'
  | 'himoya_magistr'
  | 'himoya_kurs'
  | 'amaliyot'
  | 'topshiriq'
  | 'dars_maktab'
  | 'dars_oliy'
  | 'ochiq_dars'
  | 'erkin'

/** `WebDeckOrder.language` — taqdimot tili (interfeys tilidan farqli). */
export type DeckLanguage =
  'uz' | 'uz_cyrl' | 'uz_new' | 'kaa' | 'ru' | 'en' | 'tg' | 'kk' | 'ky' | 'tk' | 'tr' | 'de' | 'fr'

/** `WebLanguage.language` — interfeys tili. */
export type InterfaceLanguage = 'uz' | 'uz_cyrl' | 'ru'

/** `WebFeedback.reasons` elementi. */
export type FeedbackReason =
  'design' | 'text' | 'facts' | 'spelling' | 'images' | 'slides' | 'title' | 'other'

/** `SkeletonSlide.kinds` elementi. */
export type SlideKind =
  | 'bullets'
  | 'steps'
  | 'compare'
  | 'stats'
  | 'timeline'
  | 'quote'
  | 'chart'
  | 'table'
  | 'text'
  | 'image'

export interface ValidationError {
  loc: (string | number)[]
  msg: string
  type: string
  input?: unknown
  ctx?: Record<string, unknown>
}

export interface HTTPValidationError {
  detail?: ValidationError[]
}

// ---------- auth ----------

export interface WebLoginStart {
  /** Shu bilan `GET /auth/login/{login_id}` soʻraladi. */
  login_id: string
  /** Tugma yoki QR: bot tasdiqlashni soʻraydi. */
  bot_url: string
  expires_at: string
}

export interface WebLoginPoll {
  state: 'waiting' | 'done' | 'declined' | 'expired'
  /** Faqat bir marta, `done` bilan. */
  tokens?: WebTokens | null
}

export interface WebTokens {
  access_token: string
  refresh_token: string
  token_type?: string
  /** Access token necha soniya yashaydi. */
  expires_in: number
}

export interface WebRefresh {
  refresh_token: string
}

// ---------- me ----------

/** Titul varagʻi. Har maydon ixtiyoriy. */
export interface DeckMeta {
  full_name?: string | null
  university?: string | null
  faculty?: string | null
  department?: string | null
  group?: string | null
  supervisor?: string | null
  school?: string | null
  subject?: string | null
  city?: string | null
  year?: number | null
  grade?: number | null
  /** ISO sana (`YYYY-MM-DD`). */
  day?: string | null
}

export interface WebMe {
  id: number
  first_name: string | null
  username: string | null
  language: string
  role: string | null
  /** Toʻlangan pul, soʻm. */
  balance: number
  /** Bonus, soʻm; balansdan oldin sarflanadi. */
  cashback: number
  profile: DeckMeta
  profile_fields: string[]
  required_channels?: string[]
}

export interface WebLanguage {
  language: InterfaceLanguage
}

/** `PUT /me/role` — `WebMe.role` ning yozish shakli. */
export type Role = 'talaba' | 'oqituvchi'

export interface WebRole {
  role: Role
}

/** `GET /support` (ochiq): botning aloqa havolasi; `null` — qator yashiriladi. */
export interface WebSupport {
  url: string | null
}

export interface WebReferral {
  link: string
  bonus: number
  invited: number
  /** Haqiqatda toʻlangan referal bonusi, soʻm — `bonus × invited` emas. */
  earned?: number
}

export interface WebTransaction {
  id: string
  account: string
  kind: string
  /** Sarflashda manfiy. */
  amount: number
  balance_after: number
  generation_id: string | null
  /** Taqdimot haqidagi yozuvda (sarf, qaytarish) — mavzu va slaydlar soni. */
  topic?: string | null
  slide_count?: number | null
  /** Toʻldirishda — `payme | click | uzum | stars`. */
  provider?: string | null
  created_at: string
}

export interface WebTransactions {
  items: WebTransaction[]
  page: number
  pages: number
  total: number
}

// ---------- katalog ----------

export interface WebPurpose {
  key: string
  /** `talaba`, `oqituvchi` yoki `null` — hammaniki. */
  role: string | null
}

export interface WebPurposes {
  purposes: WebPurpose[]
}

export interface GalleryCategory {
  key: string
  templates: string[]
}

export interface WebGallery {
  purpose: string
  categories: GalleryCategory[]
  /** Bitta keng rasm — uchta slayd yonma-yon. */
  pictures: Record<string, string>
  /** Namuna taqdimot slaydma-slayd (titul birinchi); eski backendda yoʻq. */
  pages?: Record<string, string[]>
}

export interface WebFeedbackReasons {
  reasons: string[]
}

export interface WebTier {
  min_slides: number
  max_slides: number
  price: number
}

export interface WebPricing {
  per_slide_price: number
  min_slide_count: number
  max_slide_count: number
  default_slide_count: number
  tiers: WebTier[]
  /** 0 — chizilgan rasmlar sotuvda yoʻq. */
  ai_images_price: number
}

// ---------- taqdimot yaratish ----------

export interface WebDeckOrder {
  /** 3..300 belgi. */
  topic: string
  purpose?: Purpose
  grade?: number | null
  language?: DeckLanguage
  /** 3..100. */
  slide_count: number
  density?: Density
  template?: string | null
  ai_images?: boolean
  plan?: string[] | null
  fast?: boolean
  source_id?: string | null
}

/** Reja ekranida qoldirilgan slayd: `index` — koʻrsatilgan `skeleton.slides` dagi oʻrni, yangisida yoʻq. */
export interface WebPlanSlide {
  index?: number | null
  /** 1..90 belgi. */
  title: string
  /** Berilmasa — slayd qanday boʻlsa shunday. */
  section?: boolean | null
}

export interface WebApprove {
  template?: string | null
  density?: Density | null
  ai_images?: boolean | null
  /** Butun reja yangi tartibda (1..100); berilmasa — reja oʻzgarmaydi. */
  slides?: WebPlanSlide[] | null
}

/** `PUT /decks/{id}/plan` — tahrir saqlanadi, narx qayta hisoblanadi, tasdiqlanmaydi. */
export interface WebPlanEdit {
  slides: WebPlanSlide[]
}

export interface SkeletonSlide {
  title: string
  point: string
  kinds: SlideKind[]
  fact_ids: string[]
  section?: boolean
}

export interface Skeleton {
  topic: string
  slides: SkeletonSlide[]
}

export interface WebJobProgress {
  /** Kalit: `step_planning`, `rendering` … */
  step?: string | null
  step_args?: Record<string, number | string>
  titles?: string[]
  /** Yozilayotgan slayd, 1 dan — faqat `step_writing` da; boshqa bosqichda `null`. */
  slide?: number | null
  /** Slaydlar soni — `step_writing`, `step_drawing`, `rendering` da; aks holda `null`. */
  slides?: number | null
  /** `error_kind`. */
  failed?: string | null
  /** `true` — qayta urinish bepul. */
  outline_kept?: boolean
}

export interface WebGeneration {
  id: string
  /** `queued | running | outline_ready | rendering | done | failed | cancelled`. */
  status: string
  topic: string
  purpose: string
  language: string
  slide_count: number
  slide_max: number | null
  template: string
  /** `outline_ready` da — tasdiqlash narxi, soʻm. */
  charge: number
  skeleton: Skeleton | null
  /** `skeleton.slides` dagi muqova va yakuniy "rahmat" oʻrinlari — tahrirlanmaydi. */
  fixed_slides?: number[]
  progress: WebJobProgress | null
  error_kind: string | null
  has_file: boolean
  /** Dars ishlanmasi chatga yetib bordi — `GET /library/{id}/lesson-plan` beradi (#359). `done` dan bir necha soniya keyin. */
  has_lesson_plan?: boolean
  created_at: string
}

export interface WebSource {
  source_id: string
  /** Mavzu uchun boshlangʻich qiymat. */
  title: string
}

export interface WebTopicText {
  /** 1..500. */
  text: string
}

export interface TopicVerdict {
  topic: string
  outcome: 'topic' | 'trimmed' | 'refused' | 'failed'
}

// ---------- kutubxona ----------

/** `GET /library/{id}/file` dagi `format`. */
export type DeckFormat = 'pptx' | 'pdf'

export interface WebDeck {
  id: string
  topic: string
  purpose: string
  language: string
  slide_count: number
  template: string
  output_format: string
  /** `GET /library/{id}/file?format=` beradigan fayllar: `["pptx"]`, `["pptx", "pdf"]` yoki `["pdf"]` (#327). */
  formats: string[]
  hand_edited: boolean
  /** Dars ishlanmasi bor — `GET /library/{id}/lesson-plan` (#359). */
  has_lesson_plan?: boolean
  created_at: string
}

/**
 * Hali tayyorlanayotgan taqdimot — kutubxonadagi «Tayyorlanmoqda» banneri, `GET /decks/{id}` ga olib boradi.
 * `status`: `queued | running | outline_ready | rendering`; `progress` botda buyurtma qilinganda `null`.
 */
export interface WebDeckInProgress {
  id: string
  topic: string
  purpose: string
  status: string
  progress: WebJobProgress | null
  created_at: string
}

/** `page` 0 dan. `total`/`pages` — `q` va `purpose` qoldirganlar; `in_progress` filtrga bogʻliq emas. */
export interface WebLibrary {
  decks: WebDeck[]
  page: number
  pages: number
  total: number
  in_progress: WebDeckInProgress[]
}

export interface WebRestyle {
  template: string
}

export interface WebQueued {
  /** `false` — hech narsa chizilmaydi: oʻzgarish yoʻq yoki bu koʻrinish allaqachon bor (#302). */
  queued: boolean
  /**
   * Taqdimot **versiyasi** id'si (#302) — `GET /decks/{id}` va `/library/{id}` shu bilan ishlaydi.
   * `queued: false` boʻlsa ham kelishi mumkin — oʻsha koʻrinishdagi tayyor versiya.
   */
  deck_id?: string | null
}

export interface DefenceQuestion {
  question: string
  answer: string
}

export interface WebQuestions {
  questions: DefenceQuestion[]
}

export interface WebFeedback {
  /** 1..5. */
  score: number
  reasons?: FeedbackReason[]
  comment?: string | null
}

export interface FeedbackView {
  score: number
  reasons?: string[]
  comment?: string | null
}

// ---------- matn tahriri ----------

export interface EditableText {
  /** `slides.3.blocks.0.items.2` — oʻzgarishsiz qaytariladi. */
  path: string
  value: string
  multiline?: boolean
}

export interface EditableSlide {
  number: number
  texts: EditableText[]
}

export interface EditablePicture {
  path: string
  slide: number
  query: string
  asset_id?: number | null
  url?: string | null
  credit?: string | null
}

export interface DeckTextView {
  topic: EditableText
  slides: EditableSlide[]
  pictures?: EditablePicture[]
  profile: DeckMeta
  fields: string[]
  language: string
}

export interface PictureChoice {
  asset_id: number
  query: string
}

export interface DeckEdit {
  profile: DeckMeta
  texts?: Record<string, string>
  pictures?: Record<string, PictureChoice>
}

export interface PictureSearch {
  path: string
  query?: string | null
  seen?: number[]
}

export interface PictureFound {
  found: boolean
  picture?: EditablePicture | null
}

// ---------- toʻldirish ----------

export interface WebTopupOptions {
  enabled: boolean
  providers: string[]
  packages: number[]
  min_amount: number
  /** 0 — faqat paketlar. */
  max_amount: number
}

export interface WebTopupOrder {
  amount: number
  provider: string
}

export interface WebTopup {
  order_id: string
  amount: number
  provider: string
  /** `created | paid | cancelled | refunded`. */
  status: string
  checkout_url: string | null
}
