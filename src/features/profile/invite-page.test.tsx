import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { tokenStore } from '@/api/token-store'
import type { WebReferral } from '@/api/types'
import { I18nProvider, translate } from '@/i18n'
import { InvitePage } from './invite-page'

const uz = (key: Parameters<typeof translate>[1]) => translate('uz', key)

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })

const fetchMock = vi.fn<typeof fetch>()

function renderInvite(referral: WebReferral) {
  fetchMock.mockImplementation(async () => json(200, referral))
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(
    <I18nProvider>
      <QueryClientProvider client={client}>
        <MemoryRouter>
          <InvitePage />
        </MemoryRouter>
      </QueryClientProvider>
    </I18nProvider>,
  )
}

beforeEach(() => {
  localStorage.setItem('taqdimchi.language', 'uz')
  tokenStore.set({ access_token: 'a', refresh_token: 'r', expires_in: 900 })
  fetchMock.mockReset()
  vi.stubGlobal('fetch', fetchMock)
})

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('InvitePage', () => {
  it('shows the bonus, the link, who came and shares through Telegram', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined)
    vi.stubGlobal('navigator', { ...navigator, clipboard: { writeText } })
    renderInvite({ link: 'https://t.me/taqdimchi_aibot?start=ref_7', bonus: 3000, invited: 4 })

    expect(await screen.findByText('+3 000 soʻm')).toBeInTheDocument()
    expect(screen.getByText('t.me/taqdimchi_aibot?start=ref_7')).toBeInTheDocument()
    expect(screen.getByText('4')).toBeInTheDocument()

    const share = screen.getByRole('link', { name: uz('invite.share') })
    const url = new URL(share.getAttribute('href') ?? '')
    expect(url.origin + url.pathname).toBe('https://t.me/share/url')
    expect(url.searchParams.get('url')).toBe('https://t.me/taqdimchi_aibot?start=ref_7')

    fireEvent.click(screen.getByRole('button', { name: uz('invite.copy') }))
    expect(await screen.findByRole('button', { name: uz('invite.copied') })).toBeInTheDocument()
    expect(writeText).toHaveBeenCalledWith('https://t.me/taqdimchi_aibot?start=ref_7')
  })

  it('shows the bonus actually earned, not bonus × invited', async () => {
    renderInvite({ link: 'https://t.me/b?start=ref_7', bonus: 3000, invited: 4, earned: 6000 })

    expect(await screen.findByText(uz('invite.earned'))).toBeInTheDocument()
    expect(screen.getByText('6 000 soʻm')).toBeInTheDocument()
    expect(screen.queryByText('12 000 soʻm')).toBeNull()
  })

  it('does not offer a link that is missing or unsafe', async () => {
    renderInvite({ link: 'javascript:alert(1)', bonus: 0, invited: 0 })

    expect(await screen.findByText(uz('invite.noLink'))).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: uz('invite.share') })).toBeNull()
    expect(screen.queryByText(uz('invite.perFriend'))).toBeNull()
  })
})
