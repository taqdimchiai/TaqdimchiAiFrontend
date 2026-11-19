import { translate, type MessageKey, type TArgs } from '@/i18n'
import { formatDate, formatSom } from './format'

const tFor = (language: 'uz' | 'ru') => (key: MessageKey, args?: TArgs) =>
  translate(language, key, args)

describe('formatSom', () => {
  it('groups thousands with a no-break space', () => {
    expect(formatSom(12000, tFor('uz'))).toBe('12 000 soʻm')
    expect(formatSom(1250000, tFor('ru'))).toBe('1 250 000 сум')
  })

  it('handles small and negative amounts', () => {
    expect(formatSom(0, tFor('uz'))).toBe('0 soʻm')
    expect(formatSom(-3500, tFor('uz'))).toBe('−3 500 soʻm')
  })
})

describe('formatDate', () => {
  const now = new Date('2026-11-19T12:00:00Z')

  it('omits the year inside the current year', () => {
    expect(formatDate('2026-11-18T10:00:00Z', tFor('uz'), now)).toBe('18-noyabr')
    expect(formatDate('2026-11-18T10:00:00Z', tFor('ru'), now)).toBe('18 ноября')
  })

  it('adds the year for older dates and ignores garbage', () => {
    expect(formatDate('2025-03-02T10:00:00Z', tFor('uz'), now)).toBe('2-mart, 2025')
    expect(formatDate('nope', tFor('uz'), now)).toBe('')
  })
})
