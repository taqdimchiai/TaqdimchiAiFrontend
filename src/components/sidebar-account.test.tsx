import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { tokenStore } from '@/api/token-store'
import type { WebMe } from '@/api/types'
import { I18nProvider, translate } from '@/i18n'
import { SidebarAccount } from './sidebar-account'

const uz = (key: Parameters<typeof translate>[1]) => translate('uz', key)

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })

const me: WebMe = {
  id: 7,
  first_name: 'Jasur',
  username: 'jasur_k',
  language: 'uz',
  role: 'oqituvchi',
  balance: 12000,
  cashback: 500,
  profile: {},
  profile_fields: [],
}

const fetchMock = vi.fn<typeof fetch>()

function renderAccount() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <I18nProvider>
      <QueryClientProvider client={client}>
        <MemoryRouter>
          <SidebarAccount />
        </MemoryRouter>
      </QueryClientProvider>
    </I18nProvider>,
  )
}

beforeEach(() => {
  localStorage.clear()
  localStorage.setItem('taqdimchi.language', 'uz')
  tokenStore.set({ access_token: 'a', refresh_token: 'r', expires_in: 900 })
  fetchMock.mockReset()
  vi.stubGlobal('fetch', fetchMock)
})

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('SidebarAccount', () => {
  it('links the balance to /balans and shows the name and role', async () => {
    fetchMock.mockResolvedValue(json(200, me))
    renderAccount()

    const link = await screen.findByRole('link', { name: /12\s000/ })
    expect(link).toHaveAttribute('href', '/balans')
    expect(screen.getByText('Jasur')).toBeInTheDocument()
    expect(screen.getByText(uz('nav.roleOqituvchi'))).toBeInTheDocument()
  })

  it('falls back to @username and hides an unknown role', async () => {
    fetchMock.mockResolvedValue(json(200, { ...me, first_name: null, role: null }))
    renderAccount()

    expect(await screen.findByText('@jasur_k')).toBeInTheDocument()
    expect(screen.queryByText(uz('nav.roleTalaba'))).toBeNull()
    expect(screen.queryByText(uz('nav.roleOqituvchi'))).toBeNull()
  })

  it('renders nothing when /me fails', async () => {
    fetchMock.mockResolvedValue(json(500, { detail: 'boom' }))
    const { container } = renderAccount()

    await vi.waitFor(() => expect(container).toBeEmptyDOMElement())
  })
})
