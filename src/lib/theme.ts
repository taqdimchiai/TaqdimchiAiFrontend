/**
 * Kunduzgi / tungi rejim. Standart — kunduzgi: sayt koʻpincha Telegram/Instagram
 * ichida tizim darkida ochiladi, foydalanuvchilar esa tungi fonni tanlamagan (#356).
 * `<html data-theme>` doim qoʻyiladi; `system` da tokens.css tizim sozlamasiga ergashadi.
 * JS yuklanguncha belgi yoʻq — kunduzgi, shuning uchun tungi "miltillash" boʻlmaydi.
 * Tanlov faqat shu brauzerda (`localStorage`).
 */
export const THEMES = ['system', 'light', 'dark'] as const
export type Theme = (typeof THEMES)[number]

const THEME_KEY = 'taqdimchi.theme'
const DEFAULT_THEME: Theme = 'light'

/** Brauzer paneli rangi — `surface` tokeni (tokens.css). */
const BAR_COLOR = { light: '#F3F6FD', dark: '#0B1030' } as const

const isTheme = (value: unknown): value is Theme => THEMES.includes(value as Theme)

export function getTheme(): Theme {
  try {
    const saved = localStorage.getItem(THEME_KEY)
    return isTheme(saved) ? saved : DEFAULT_THEME
  } catch {
    return DEFAULT_THEME
  }
}

function isDark(theme: Theme) {
  if (theme !== 'system') return theme === 'dark'
  return typeof window.matchMedia === 'function'
    ? window.matchMedia('(prefers-color-scheme: dark)').matches
    : false
}

function apply(theme: Theme) {
  document.documentElement.dataset.theme = theme
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute('content', BAR_COLOR[isDark(theme) ? 'dark' : 'light'])
}

export function setTheme(theme: Theme) {
  try {
    if (theme === DEFAULT_THEME) localStorage.removeItem(THEME_KEY)
    else localStorage.setItem(THEME_KEY, theme)
  } catch {
    // Saqlov yopiq: tanlov shu sahifa yopilguncha yashaydi.
  }
  apply(theme)
}

/** Ilova ochilganda, birinchi chizishdan oldin. */
export function applyStoredTheme() {
  apply(getTheme())
}
