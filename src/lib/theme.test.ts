import { applyStoredTheme, getTheme, setTheme } from './theme'

beforeEach(() => {
  localStorage.clear()
  delete document.documentElement.dataset.theme
})

describe('theme', () => {
  it('follows the system by default', () => {
    applyStoredTheme()
    expect(getTheme()).toBe('system')
    expect(document.documentElement.dataset.theme).toBeUndefined()
  })

  it('keeps a picked theme and puts it on <html>', () => {
    setTheme('dark')
    expect(document.documentElement.dataset.theme).toBe('dark')
    delete document.documentElement.dataset.theme
    applyStoredTheme()
    expect(document.documentElement.dataset.theme).toBe('dark')
  })

  it('forgets the pick when set back to system', () => {
    setTheme('light')
    setTheme('system')
    expect(getTheme()).toBe('system')
    expect(document.documentElement.dataset.theme).toBeUndefined()
  })

  it('ignores a value it does not know', () => {
    localStorage.setItem('taqdimchi.theme', 'sepia')
    expect(getTheme()).toBe('system')
  })
})
