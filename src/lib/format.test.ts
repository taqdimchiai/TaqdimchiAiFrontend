import { translate, type MessageKey, type TArgs } from '@/i18n'
import { formatSom } from './format'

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
