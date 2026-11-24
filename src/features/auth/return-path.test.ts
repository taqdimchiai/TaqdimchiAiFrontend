import { loginUrl, safeReturnPath } from './return-path'

describe('safeReturnPath', () => {
  it('keeps a path on this site', () => {
    expect(safeReturnPath('/taqdimotlar/5?tab=1')).toBe('/taqdimotlar/5?tab=1')
  })

  it('falls back home for anything that could leave the site or loop', () => {
    for (const value of [
      null,
      '',
      'https://evil.uz',
      '//evil.uz',
      '/\\evil.uz',
      '/kirish',
      '/kirish?keyin=/',
    ]) {
      expect(safeReturnPath(value)).toBe('/')
    }
  })
})

describe('loginUrl', () => {
  it('carries the page to come back to', () => {
    expect(loginUrl('/taqdimot/7')).toBe('/kirish?keyin=%2Ftaqdimot%2F7')
    expect(loginUrl('/')).toBe('/kirish')
  })
})
