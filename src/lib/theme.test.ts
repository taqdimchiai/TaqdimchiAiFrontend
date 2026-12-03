import { applyStoredTheme, getTheme, setTheme } from './theme'

beforeEach(() => {
  localStorage.clear()
  delete document.documentElement.dataset.theme
})

describe('theme', () => {
  it('is light by default, whatever the system says', () => {
    applyStoredTheme()
    expect(getTheme()).toBe('light')
    expect(document.documentElement.dataset.theme).toBe('light')
  })

  it('keeps a picked theme and puts it on <html>', () => {
    setTheme('dark')
    expect(document.documentElement.dataset.theme).toBe('dark')
    delete document.documentElement.dataset.theme
    applyStoredTheme()
    expect(document.documentElement.dataset.theme).toBe('dark')
  })

  it('remembers "system" as a choice of its own', () => {
    setTheme('system')
    expect(getTheme()).toBe('system')
    expect(document.documentElement.dataset.theme).toBe('system')
  })

  it('forgets the pick when set back to light', () => {
    setTheme('dark')
    setTheme('light')
    expect(localStorage.getItem('taqdimchi.theme')).toBeNull()
    expect(getTheme()).toBe('light')
  })

  it('ignores a value it does not know', () => {
    localStorage.setItem('taqdimchi.theme', 'sepia')
    expect(getTheme()).toBe('light')
  })
})
