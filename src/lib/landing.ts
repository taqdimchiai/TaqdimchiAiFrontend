import type { Language } from '@/i18n'

/**
 * Landing (`TaqdimchiAiLanding`, alohida statik sayt) — har til oʻz sahifasida
 * (landingdagi `hreflang` bilan bir xil). Havola foydalanuvchini xizmat haqidagi
 * sahifaga olib boradi va Googlega landingni koʻrsatadi.
 */
const LANDING_ORIGIN = 'https://taqdimchi.uz'

const LANDING_PATH: Record<Language, string> = {
  uz: '/',
  uz_cyrl: '/uz-cyrl/',
  ru: '/ru/',
}

export function landingUrl(language: Language): string {
  return LANDING_ORIGIN + LANDING_PATH[language]
}
