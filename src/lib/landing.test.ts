import { describe, expect, it } from 'vitest'
import { landingUrl } from './landing'

describe('landingUrl', () => {
  it('opens the landing page in the interface language', () => {
    expect(landingUrl('uz')).toBe('https://taqdimchi.uz/')
    expect(landingUrl('uz_cyrl')).toBe('https://taqdimchi.uz/uz-cyrl/')
    expect(landingUrl('ru')).toBe('https://taqdimchi.uz/ru/')
  })
})
