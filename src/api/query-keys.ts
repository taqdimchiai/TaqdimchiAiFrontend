/**
 * Har bir query kaliti shu yerda. Joyida `['decks', id]` yozilmaydi.
 * `all()` — invalidatsiya uchun prefiks.
 */
export const queryKeys = {
  /** Ilova ochilganda refresh token bilan sessiyani tiklash. */
  session: () => ['session'] as const,
  auth: {
    /** `POST /auth/login` — sahifa ochilganda bitta kirish. */
    start: () => ['auth', 'login'] as const,
    poll: (loginId: string) => ['auth', 'login', loginId] as const,
  },
  me: {
    all: () => ['me'] as const,
    detail: () => ['me', 'detail'] as const,
    referral: () => ['me', 'referral'] as const,
    transactionsAll: () => ['me', 'transactions'] as const,
    transactions: (page: number) => ['me', 'transactions', page] as const,
    /** W_Tarix: "Yana yuklash" bilan sahifalar ketma-ket (`useInfiniteQuery`). */
    history: () => ['me', 'transactions', 'history'] as const,
  },
  catalog: {
    purposes: () => ['catalog', 'purposes'] as const,
    templates: (purpose?: string, grade?: number | null) =>
      ['catalog', 'templates', purpose ?? null, grade ?? null] as const,
    feedbackReasons: () => ['catalog', 'feedback-reasons'] as const,
    pricing: () => ['catalog', 'pricing'] as const,
    support: () => ['catalog', 'support'] as const,
  },
  decks: {
    all: () => ['decks'] as const,
    /** `GET /decks/active` — `busy` oynasi. */
    active: () => ['decks', 'active'] as const,
    detail: (deckId: string) => ['decks', deckId] as const,
  },
  library: {
    all: () => ['library'] as const,
    lists: () => ['library', 'list'] as const,
    /** `page` — backendniki kabi 0 dan. */
    list: (query: { page: number; q?: string; purposes?: readonly string[] }) =>
      ['library', 'list', query] as const,
    deck: (deckId: string) => ['library', deckId, 'deck'] as const,
    questions: (deckId: string) => ['library', deckId, 'questions'] as const,
    feedback: (deckId: string) => ['library', deckId, 'feedback'] as const,
    text: (deckId: string) => ['library', deckId, 'text'] as const,
  },
  topups: {
    options: () => ['topups', 'options'] as const,
    detail: (orderId: string) => ['topups', orderId] as const,
  },
} as const
