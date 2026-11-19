import { ru } from './ru'
import { translate } from './index'
import { uz } from './uz'

describe('translate', () => {
  it('fills placeholders', () => {
    expect(translate('uz', 'money.som', { amount: '12 000' })).toBe('12 000 soʻm')
  })

  it('derives uz_cyrl from uz and keeps placeholders', () => {
    expect(translate('uz_cyrl', 'money.som', { amount: '5' })).toBe('5 сўм')
    expect(translate('uz_cyrl', 'nav.library')).toBe('Тақдимотлар')
  })

  it('keeps an unknown placeholder as written', () => {
    expect(translate('ru', 'money.som')).toBe('{amount} сум')
  })

  it('ru has exactly the uz keys', () => {
    expect(Object.keys(ru).sort()).toEqual(Object.keys(uz).sort())
  })

  it('uz uses the modifier letter, not an ASCII apostrophe', () => {
    const bad = Object.values(uz).filter((text) => /[oOgG]['‘’`]/.test(text))
    expect(bad).toEqual([])
  })
})
