import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router-dom'
import { tokenStore } from '@/api/token-store'
import { I18nProvider, translate } from '@/i18n'
import { GalleryPage } from './gallery-page'

const uz = (key: Parameters<typeof translate>[1]) => translate('uz', key)

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })

const fetchMock = vi.fn<typeof fetch>()

function renderGallery() {
  const router = createMemoryRouter([{ path: '/dizaynlar', element: <GalleryPage /> }], {
    initialEntries: ['/dizaynlar'],
  })
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(
    <I18nProvider>
      <QueryClientProvider client={client}>
        <RouterProvider router={router} />
      </QueryClientProvider>
    </I18nProvider>,
  )
}

beforeEach(() => {
  localStorage.clear()
  localStorage.setItem('taqdimchi.language', 'uz')
  tokenStore.clear()
  fetchMock.mockReset()
  vi.stubGlobal('fetch', fetchMock)
})

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('GalleryPage', () => {
  it('shows the catalog without a token and offers to sign in', async () => {
    fetchMock.mockResolvedValue(
      json(200, {
        purpose: 'erkin',
        categories: [{ key: 'minimal', templates: ['halqa', 'qirmizi'] }],
        pictures: {
          halqa: '/api/v1/templates/halqa.jpg?v=1',
          qirmizi: '/api/v1/templates/qirmizi.jpg?v=1',
        },
      }),
    )

    renderGallery()

    const second = await screen.findByRole('radio', { name: 'Qirmizi' })
    const [input, init] = fetchMock.mock.calls[0]!
    expect(String(input)).toMatch(/\/templates$/)
    expect(new Headers(init?.headers).has('Authorization')).toBe(false)

    fireEvent.click(second)
    expect(second).toHaveAttribute('aria-checked', 'true')
    expect(screen.getByRole('img', { name: 'Qirmizi' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: uz('gallery.signIn') })).toHaveAttribute(
      'href',
      '/kirish',
    )
  })

  it('offers a retry when the catalog does not load', async () => {
    fetchMock.mockResolvedValue(json(503, { detail: 'queue_down' }))

    renderGallery()

    expect(await screen.findByRole('button', { name: uz('action.retry') })).toBeInTheDocument()
  })
})
