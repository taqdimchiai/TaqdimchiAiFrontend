import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import { tokenStore } from '@/api/token-store'
import { I18nProvider, translate, useT } from '@/i18n'
import { useServerLanguage } from './me'

function Probe() {
  useServerLanguage()
  return <p>{useT()('profile.logout')}</p>
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('useServerLanguage', () => {
  it('takes the interface language from WebMe after sign-in', async () => {
    localStorage.setItem('taqdimchi.language', 'uz')
    tokenStore.set({ access_token: 'a', refresh_token: 'r', expires_in: 900 })
    vi.stubGlobal(
      'fetch',
      vi.fn<typeof fetch>(async () =>
        Response.json({ id: 1, language: 'ru', role: null, balance: 0, cashback: 0 }),
      ),
    )
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    render(
      <I18nProvider>
        <QueryClientProvider client={client}>
          <Probe />
        </QueryClientProvider>
      </I18nProvider>,
    )

    expect(screen.getByText(translate('uz', 'profile.logout'))).toBeInTheDocument()
    expect(await screen.findByText(translate('ru', 'profile.logout'))).toBeInTheDocument()
    expect(localStorage.getItem('taqdimchi.language')).toBe('ru')
  })
})
