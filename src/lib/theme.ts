/**
 * Kunduzgi / tungi rejim. `system` — `<html>` da `data-theme` yoʻq, tokens.css
 * tizim sozlamasiga ergashadi. Tanlov faqat shu brauzerda (`localStorage`).
 */
export const THEMES = ['system', 'light', 'dark'] as const
export type Theme = (typeof THEMES)[number]

const THEME_KEY = 'taqdimchi.theme'

const isTheme = (value: unknown): value is Theme => THEMES.includes(value as Theme)

export function getTheme(): Theme {
  try {
    const saved = localStorage.getItem(THEME_KEY)
    return isTheme(saved) ? saved : 'system'
  } catch {
    return 'system'
  }
}

function apply(theme: Theme) {
  const root = document.documentElement
  if (theme === 'system') delete root.dataset.theme
  else root.dataset.theme = theme
}

export function setTheme(theme: Theme) {
  try {
    if (theme === 'system') localStorage.removeItem(THEME_KEY)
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
