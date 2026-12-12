import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, fireEvent, render, screen } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router-dom'
import { tokenStore } from '@/api/token-store'
import { I18nProvider, translate } from '@/i18n'
import { LoginPage } from './login-page'

const uz = (key: Parameters<typeof translate>[1]) => translate('uz', key)

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })

const fetchMock = vi.fn<typeof fetch>()

function renderLogin(from?: string) {
  const router = createMemoryRouter(
    [
      { path: '/kirish', element: <LoginPage /> },
      { path: '/', element: <p>home</p> },
      { path: '/taqdimotlar', element: <p>library</p> },
    ],
    {
      initialEntries: [
        { pathname: '/kirish', search: from ? `?keyin=${encodeURIComponent(from)}` : '' },
      ],
    },
  )
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(
    <I18nProvider>
      <QueryClientProvider client={client}>
        <RouterProvider router={router} />
      </QueryClientProvider>
    </I18nProvider>,
  )
}

const inFuture = () => new Date(Date.now() + 5 * 60_000).toISOString()

beforeEach(() => {
  localStorage.clear()
  sessionStorage.clear()
  localStorage.setItem('taqdimchi.language', 'uz')
  tokenStore.clear()
  fetchMock.mockReset()
  vi.stubGlobal('fetch', fetchMock)
})

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

describe('LoginPage', () => {
  it('opens the bot, waits, and signs in on done', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    let state = 'waiting'
    fetchMock.mockImplementation(async (input) => {
      const url = String(input)
      if (url.endsWith('/auth/login'))
        return json(200, {
          login_id: 'abcdefgh12',
          bot_url: 'https://t.me/taqdimchi_aibot?start=web_abcdefgh12',
          expires_at: inFuture(),
        })
      if (url.endsWith('/auth/login/abcdefgh12'))
        return json(
          200,
          state === 'done'
            ? { state, tokens: { access_token: 'a', refresh_token: 'r', expires_in: 900 } }
            : { state },
        )
      return json(404, {})
    })

    renderLogin('/taqdimotlar')

    const button = await screen.findByRole('link', { name: uz('login.button') })
    expect(button).toHaveAttribute('href', 'https://t.me/taqdimchi_aibot?start=web_abcdefgh12')
    expect(button).toHaveAttribute('target', '_blank')

    fireEvent.click(button)
    expect(await screen.findByText(uz('login.waitingTitle'))).toBeInTheDocument()

    state = 'done'
    await act(() => vi.advanceTimersByTimeAsync(2100))

    expect(await screen.findByText('library')).toBeInTheDocument()
    expect(tokenStore.getStatus()).toBe('signed-in')
    expect(tokenStore.getRefresh()).toBe('r')
  })

  it('offers a fresh login once the old one expired', async () => {
    let started = 0
    fetchMock.mockImplementation(async (input) => {
      const url = String(input)
      if (url.endsWith('/auth/login')) {
        started += 1
        return json(200, {
          login_id: `login${started}xyz`,
          bot_url: `https://t.me/taqdimchi_aibot?start=web_${started}`,
          expires_at: inFuture(),
        })
      }
      return json(200, { state: started === 1 ? 'expired' : 'waiting' })
    })

    renderLogin()

    expect(await screen.findByText(uz('login.expired'))).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: uz('action.retry') }))

    const button = await screen.findByRole('link', { name: uz('login.button') })
    expect(button).toHaveAttribute('href', 'https://t.me/taqdimchi_aibot?start=web_2')
    expect(started).toBe(2)
  })

  it('refuses a bot link that is not https or tg', async () => {
    fetchMock.mockImplementation(async (input) =>
      String(input).endsWith('/auth/login')
        ? json(200, {
            login_id: 'abcdefgh12',
            bot_url: 'javascript:alert(1)',
            expires_at: inFuture(),
          })
        : json(200, { state: 'waiting' }),
    )

    renderLogin()

    expect(await screen.findByRole('alert')).toHaveTextContent(uz('error.generic'))
    expect(screen.queryByRole('link', { name: uz('login.button') })).toBeNull()
  })

  it('words the login rate limit', async () => {
    fetchMock.mockResolvedValue(json(429, { detail: 'Too Many Requests' }))

    renderLogin()

    expect(await screen.findByRole('alert')).toHaveTextContent(uz('error.tooFast'))
  })

  it('does not load the QR code on a phone', async () => {
    fetchMock.mockImplementation(async (input) =>
      String(input).endsWith('/auth/login')
        ? json(200, {
            login_id: 'abcdefgh12',
            bot_url: 'https://t.me/taqdimchi_aibot?start=web_abcdefgh12',
            expires_at: inFuture(),
          })
        : json(200, { state: 'waiting' }),
    )

    renderLogin()

    await screen.findByRole('link', { name: uz('login.button') })
    // jsdom'da matchMedia yoʻq — telefon: QR (va `qrcode`) yuklanmaydi.
    expect(screen.queryByRole('img', { name: uz('login.qrLabel') })).toBeNull()
  })

  it('shows the QR code and the gallery link on a computer', async () => {
    vi.stubGlobal(
      'matchMedia',
      vi.fn((query: string) => ({
        matches: true,
        media: query,
        addEventListener: () => {},
        removeEventListener: () => {},
      })),
    )
    fetchMock.mockImplementation(async (input) =>
      String(input).endsWith('/auth/login')
        ? json(200, {
            login_id: 'abcdefgh12',
            bot_url: 'https://t.me/taqdimchi_aibot?start=web_abcdefgh12',
            expires_at: inFuture(),
          })
        : json(200, { state: 'waiting' }),
    )

    renderLogin()

    const qr = await screen.findByRole('img', { name: uz('login.qrLabel') })
    expect(qr.querySelector('path')?.getAttribute('d')).toMatch(/^M\d+ \d+h1v1h-1z/)
    expect(screen.getByRole('link', { name: uz('login.galleryLink') })).toHaveAttribute(
      'href',
      '/dizaynlar',
    )
    expect(screen.getByRole('link', { name: uz('login.about') })).toHaveAttribute(
      'href',
      'https://taqdimchi.uz/',
    )
  })

  it('resumes a login confirmed in the bot after the tab was reloaded', async () => {
    sessionStorage.setItem(
      'taqdimchi.login',
      JSON.stringify({
        login_id: 'kept000001',
        bot_url: 'https://t.me/taqdimchi_aibot?start=web_kept000001',
        expires_at: inFuture(),
      }),
    )
    fetchMock.mockImplementation(async (input) =>
      String(input).endsWith('/auth/login/kept000001')
        ? json(200, {
            state: 'done',
            tokens: { access_token: 'a', refresh_token: 'r', expires_in: 900 },
          })
        : json(500, {}),
    )

    renderLogin('/taqdimotlar')

    expect(await screen.findByText('library')).toBeInTheDocument()
    expect(fetchMock.mock.calls.some(([url]) => String(url).endsWith('/auth/login'))).toBe(false)
    expect(sessionStorage.getItem('taqdimchi.login')).toBeNull()
  })

  it('says the login did not finish and starts a fresh one on request', async () => {
    sessionStorage.setItem(
      'taqdimchi.login',
      JSON.stringify({
        login_id: 'kept000001',
        bot_url: 'https://t.me/taqdimchi_aibot?start=web_kept000001',
        expires_at: inFuture(),
      }),
    )
    fetchMock.mockImplementation(async (input) => {
      const url = String(input)
      if (url.endsWith('/auth/login'))
        return json(200, {
          login_id: 'fresh00001',
          bot_url: 'https://t.me/taqdimchi_aibot?start=web_fresh00001',
          expires_at: inFuture(),
        })
      return json(200, { state: 'waiting' })
    })

    renderLogin()

    expect(await screen.findByRole('alert')).toHaveTextContent(uz('login.notBackTitle'))
    expect(screen.getByRole('link', { name: uz('login.confirmInBot') })).toHaveAttribute(
      'href',
      'https://t.me/taqdimchi_aibot?start=web_kept000001',
    )

    fireEvent.click(screen.getByRole('button', { name: uz('login.restart') }))

    expect(await screen.findByRole('link', { name: uz('login.button') })).toHaveAttribute(
      'href',
      'https://t.me/taqdimchi_aibot?start=web_fresh00001',
    )
    expect(sessionStorage.getItem('taqdimchi.login')).toBeNull()
  })

  it('keeps the login in this tab once the bot is opened', async () => {
    fetchMock.mockImplementation(async (input) =>
      String(input).endsWith('/auth/login')
        ? json(200, {
            login_id: 'abcdefgh12',
            bot_url: 'https://t.me/taqdimchi_aibot?start=web_abcdefgh12',
            expires_at: inFuture(),
          })
        : json(200, { state: 'waiting' }),
    )

    renderLogin()

    const button = await screen.findByRole('link', { name: uz('login.button') })
    expect(sessionStorage.getItem('taqdimchi.login')).toBeNull()
    fireEvent.click(button)
    expect(JSON.parse(sessionStorage.getItem('taqdimchi.login') ?? '{}')).toMatchObject({
      login_id: 'abcdefgh12',
    })
  })
})
