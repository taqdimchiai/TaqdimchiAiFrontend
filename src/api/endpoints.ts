import { buildUrl, request, requestFile } from './client'
import type {
  DeckEdit,
  DeckFormat,
  DeckMeta,
  DeckTextView,
  FeedbackView,
  InterfaceLanguage,
  PictureFound,
  PictureSearch,
  Role,
  TopicVerdict,
  WebApprove,
  WebDeck,
  WebDeckOrder,
  WebFeedback,
  WebFeedbackReasons,
  WebGallery,
  WebGeneration,
  WebLibrary,
  WebLoginPoll,
  WebLoginStart,
  WebMe,
  WebPlanSlide,
  WebPricing,
  WebPurposes,
  WebQueued,
  WebQuestions,
  WebReferral,
  WebSource,
  WebSupport,
  WebTokens,
  WebTopup,
  WebTopupOptions,
  WebTopupOrder,
  WebTransactions,
} from './types'

/** Barcha URL satrlari shu yerda. Yoʻl — `/api/v1` dan keyingi qism. */
const id = (value: string) => encodeURIComponent(value)
const open = { auth: false } as const

export const authApi = {
  start: () => request<WebLoginStart>('/auth/login', { method: 'POST', ...open }),
  poll: (loginId: string) => request<WebLoginPoll>(`/auth/login/${id(loginId)}`, open),
  refresh: (refreshToken: string) =>
    request<WebTokens>('/auth/refresh', {
      method: 'POST',
      body: { refresh_token: refreshToken },
      ...open,
    }),
  logout: (refreshToken: string) =>
    request<null>('/auth/logout', {
      method: 'POST',
      body: { refresh_token: refreshToken },
      ...open,
    }),
}

export const meApi = {
  get: () => request<WebMe>('/me'),
  updateProfile: (profile: DeckMeta) =>
    request<WebMe>('/me/profile', { method: 'PUT', body: profile }),
  updateLanguage: (language: InterfaceLanguage) =>
    request<WebMe>('/me/language', { method: 'PUT', body: { language } }),
  updateRole: (role: Role) => request<WebMe>('/me/role', { method: 'PUT', body: { role } }),
  referral: () => request<WebReferral>('/me/referral'),
  transactions: (page: number) =>
    request<WebTransactions>('/me/transactions', { params: { page } }),
}

export const catalogApi = {
  purposes: () => request<WebPurposes>('/purposes', open),
  templates: (params: { purpose?: string; grade?: number | null } = {}) =>
    request<WebGallery>('/templates', { params, ...open }),
  feedbackReasons: () => request<WebFeedbackReasons>('/feedback/reasons', open),
  pricing: () => request<WebPricing>('/pricing', open),
  support: () => request<WebSupport>('/support', open),
  /** Shablon rasmi (`<img src>`) — sxemada yoʻq, ochiq. */
  templatePictureUrl: (key: string) => buildUrl(`/templates/${id(key)}.jpg`),
  /** Shablon namuna taqdimotining bir sahifasi (1 dan; 1 — titul slaydi). */
  templatePageUrl: (key: string, page: number) => buildUrl(`/templates/${id(key)}/${page}.jpg`),
}

export const decksApi = {
  create: (order: WebDeckOrder) =>
    request<WebGeneration>('/decks', { method: 'POST', body: order }),
  /** Foydalanuvchi navbatini band qilgan taqdimot (`busy` kutayotgani) yoki `null`. */
  active: () => request<WebGeneration | null>('/decks/active'),
  get: (deckId: string) => request<WebGeneration>(`/decks/${id(deckId)}`),
  approve: (deckId: string, choices: WebApprove = {}) =>
    request<WebGeneration>(`/decks/${id(deckId)}/approve`, { method: 'POST', body: choices }),
  /** Reja ekranidagi tahrir — tasdiqlanmaydi, javob qayta hisoblangan taqdimot. */
  savePlan: (deckId: string, slides: WebPlanSlide[]) =>
    request<WebGeneration>(`/decks/${id(deckId)}/plan`, { method: 'PUT', body: { slides } }),
  retry: (deckId: string) =>
    request<WebGeneration>(`/decks/${id(deckId)}/retry`, { method: 'POST' }),
  cancel: (deckId: string) =>
    request<WebGeneration>(`/decks/${id(deckId)}/cancel`, { method: 'POST' }),
}

export const sourcesApi = {
  /** Body — xom bayt, `FormData` emas. */
  upload: (file: Blob, filename: string) =>
    request<WebSource>('/sources', { method: 'POST', params: { filename }, body: file }),
}

export const topicsApi = {
  check: (text: string) =>
    request<TopicVerdict>('/topics/check', { method: 'POST', body: { text } }),
}

/** `GET /library`: `page` 0 dan, `q` — mavzudan parcha, `purposes` — qoldiriladigan janrlar. */
export interface LibraryQuery {
  page: number
  q?: string
  purposes?: readonly string[]
}

export const libraryApi = {
  list: ({ page, q, purposes }: LibraryQuery) =>
    request<WebLibrary>('/library', { params: { page, q, purpose: purposes } }),
  /** Bitta yetkazilgan taqdimot; yashirilgan, tugamagan yoki begona — 404. */
  deck: (deckId: string) => request<WebDeck>(`/library/${id(deckId)}`),
  /** `format` — `WebDeck.formats` dan biri; berilmasa .pptx. */
  file: (deckId: string, format?: DeckFormat) =>
    requestFile(`/library/${id(deckId)}/file${format ? `?format=${format}` : ''}`),
  remove: (deckId: string) => request<null>(`/library/${id(deckId)}`, { method: 'DELETE' }),
  restyle: (deckId: string, template: string) =>
    request<WebQueued>(`/library/${id(deckId)}/restyle`, { method: 'POST', body: { template } }),
  pdf: (deckId: string) => request<WebQueued>(`/library/${id(deckId)}/pdf`, { method: 'POST' }),
  /** Faylni bot chatiga qayta yuborish — 204, navbatga qoʻyiladi; daqiqasiga bir necha marta (429). */
  resend: (deckId: string, format?: DeckFormat) =>
    request<null>(`/library/${id(deckId)}/send`, { method: 'POST', params: { format } }),
  questions: (deckId: string) => request<WebQuestions>(`/library/${id(deckId)}/questions`),
  /** Dars ishlanmasi — chatga yuborilgan oʻsha .docx (#359); yoʻq boʻlsa 404. */
  lessonPlan: (deckId: string) => requestFile(`/library/${id(deckId)}/lesson-plan`),
  /** Hali baholanmagan — `null`. */
  feedback: (deckId: string) => request<FeedbackView | null>(`/library/${id(deckId)}/feedback`),
  saveFeedback: (deckId: string, feedback: WebFeedback) =>
    request<FeedbackView>(`/library/${id(deckId)}/feedback`, { method: 'PUT', body: feedback }),
  text: (deckId: string) => request<DeckTextView>(`/library/${id(deckId)}/text`),
  saveText: (deckId: string, edit: DeckEdit) =>
    request<WebQueued>(`/library/${id(deckId)}/text`, { method: 'PUT', body: edit }),
  findPicture: (deckId: string, search: PictureSearch) =>
    request<PictureFound>(`/library/${id(deckId)}/pictures`, { method: 'POST', body: search }),
  uploadPicture: (deckId: string, path: string, file: Blob) =>
    request<PictureFound>(`/library/${id(deckId)}/pictures/upload`, {
      method: 'POST',
      params: { path },
      body: file,
    }),
}

export const topupsApi = {
  options: () => request<WebTopupOptions>('/topups/options', open),
  create: (order: WebTopupOrder) => request<WebTopup>('/topups', { method: 'POST', body: order }),
  get: (orderId: string) => request<WebTopup>(`/topups/${id(orderId)}`),
}
