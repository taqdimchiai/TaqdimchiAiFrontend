import { createContext, createElement, useContext, useMemo, useState, type ReactNode } from 'react'
import { toCyrillic } from './cyrillic'
import { ru } from './ru'
import { uz, type MessageKey, type Messages } from './uz'

export type { MessageKey } from './uz'

/** Interfeys tili — `WebMe.language` / `WebLanguage.language` qiymatlari. */
export type Language = 'uz' | 'uz_cyrl' | 'ru'
export const LANGUAGES: readonly Language[] = ['uz', 'uz_cyrl', 'ru']

/**
 * Til nomi oʻz tilida (W_Til) — interfeys qaysi tilda boʻlmasin bir xil turadi,
 * shuning uchun lugʻatda emas: `uz_cyrl` transliteratsiyasi uni buzmasin.
 */
export const LANGUAGE_NAMES: Record<Language, { name: string; script: string }> = {
  uz: { name: 'Oʻzbekcha', script: 'Lotin yozuvi' },
  uz_cyrl: { name: 'Ўзбекча', script: 'Кирилл ёзуви' },
  ru: { name: 'Русский', script: 'Русский язык' },
}

export type TArgs = Record<string, string | number>
export type TFunction = (key: MessageKey, args?: TArgs) => string

let cyrillic: Messages | null = null
function dictionary(language: Language): Messages {
  if (language === 'ru') return ru
  if (language === 'uz_cyrl') {
    cyrillic ??= Object.fromEntries(
      Object.entries(uz).map(([key, value]) => [key, toCyrillic(value)]),
    ) as Messages
    return cyrillic
  }
  return uz
}

/** `{name}` oʻrinlarini toʻldiradi; berilmagan oʻrin oʻz holicha qoladi. */
export function translate(language: Language, key: MessageKey, args?: TArgs): string {
  const text = dictionary(language)[key]
  if (!args) return text
  return text.replace(/\{(\w+)\}/g, (match, name: string) =>
    name in args ? String(args[name]) : match,
  )
}

export function isLanguage(value: unknown): value is Language {
  return typeof value === 'string' && (LANGUAGES as readonly string[]).includes(value)
}

const STORAGE_KEY = 'taqdimchi.language'
const HTML_LANG: Record<Language, string> = { uz: 'uz', uz_cyrl: 'uz-Cyrl', ru: 'ru' }

/** Kirishdan oldin: saqlangan tanlov, boʻlmasa brauzer tili. */
function initialLanguage(): Language {
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    if (isLanguage(saved)) return saved
  } catch {
    // Saqlash yopiq (maxfiy rejim) — brauzer tiliga tushamiz.
  }
  return navigator.language.toLowerCase().startsWith('ru') ? 'ru' : 'uz'
}

function applyLanguage(language: Language) {
  document.documentElement.lang = HTML_LANG[language]
  try {
    localStorage.setItem(STORAGE_KEY, language)
  } catch {
    // Saqlanmasa ham joriy sahifada ishlaydi.
  }
}

interface I18nValue {
  language: Language
  setLanguage: (language: Language) => void
  t: TFunction
}

const I18nContext = createContext<I18nValue | null>(null)

export function I18nProvider({ children }: { children: ReactNode }) {
  const [language, setLanguageState] = useState<Language>(() => {
    const initial = initialLanguage()
    applyLanguage(initial)
    return initial
  })

  const value = useMemo<I18nValue>(
    () => ({
      language,
      setLanguage: (next) => {
        applyLanguage(next)
        setLanguageState(next)
      },
      t: (key, args) => translate(language, key, args),
    }),
    [language],
  )

  return createElement(I18nContext.Provider, { value }, children)
}

function useI18n(): I18nValue {
  const value = useContext(I18nContext)
  if (!value) throw new Error('I18nProvider is missing')
  return value
}

export const useT = (): TFunction => useI18n().t

/** Joriy til va uni oʻzgartirish (serverga `PUT /me/language` — chaqiruvchining ishi). */
export function useLanguage() {
  const { language, setLanguage } = useI18n()
  return { language, setLanguage }
}
