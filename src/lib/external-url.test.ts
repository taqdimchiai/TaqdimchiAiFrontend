import { safeExternalUrl } from './external-url'

describe('safeExternalUrl', () => {
  it('lets https and tg through', () => {
    expect(safeExternalUrl('https://t.me/taqdimchi_aibot?start=web_abc')).toBe(
      'https://t.me/taqdimchi_aibot?start=web_abc',
    )
    expect(safeExternalUrl('tg://resolve?domain=x')).toBe('tg://resolve?domain=x')
  })

  it('refuses everything else', () => {
    expect(safeExternalUrl('javascript:alert(1)')).toBeNull()
    expect(safeExternalUrl('http://t.me/x')).toBeNull()
    expect(safeExternalUrl('data:text/html,hi')).toBeNull()
    expect(safeExternalUrl('not a url')).toBeNull()
    expect(safeExternalUrl(null)).toBeNull()
  })
})
