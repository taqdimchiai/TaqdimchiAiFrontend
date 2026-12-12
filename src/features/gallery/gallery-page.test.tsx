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

  it('shows the chosen template slide by slide, its cover on the card', async () => {
    const pages = (key: string) =>
      [1, 2, 3, 4, 5, 6].map((page) => `/api/v1/templates/${key}/${page}.jpg?v=${page}`)
    fetchMock.mockResolvedValue(
      json(200, {
        purpose: 'erkin',
        categories: [{ key: 'minimal', templates: ['halqa', 'qirmizi'] }],
        pictures: {
          halqa: '/api/v1/templates/halqa.jpg?v=1',
          qirmizi: '/api/v1/templates/qirmizi.jpg?v=1',
        },
        pages: { halqa: pages('halqa'), qirmizi: pages('qirmizi') },
      }),
    )

    renderGallery()

    const second = await screen.findByRole('radio', { name: 'Qirmizi' })
    // The card shows the cover — a whole 16:9 slide, not the wide strip cropped.
    expect(second.querySelector('img')?.getAttribute('src')).toMatch(/\/qirmizi\/1\.jpg\?v=1$/)

    fireEvent.click(second)
    const slides = screen.getAllByRole('img', { name: /^Qirmizi/ })
    expect(slides).toHaveLength(6)
    expect(slides[0]).toHaveAccessibleName('Qirmizi')
    expect(slides[5]).toHaveAttribute('src', expect.stringMatching(/\/qirmizi\/6\.jpg\?v=6$/))
    expect(screen.getByText('1 / 6')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: uz('gallery.prev') })).toBeDisabled()

    fireEvent.click(screen.getByRole('radio', { name: 'Halqa' }))
    expect(screen.getAllByRole('img', { name: /^Halqa/ })).toHaveLength(6)
  })

  it('falls back to the wide picture from a backend without pages', async () => {
    fetchMock.mockResolvedValue(
      json(200, {
        purpose: 'erkin',
        categories: [{ key: 'minimal', templates: ['halqa'] }],
        pictures: { halqa: '/api/v1/templates/halqa.jpg?v=1' },
      }),
    )

    renderGallery()

    const card = await screen.findByRole('radio', { name: 'Halqa' })
    expect(card.querySelector('img')?.getAttribute('src')).toMatch(/\/halqa\.jpg\?v=1$/)
    expect(screen.getByRole('img', { name: 'Halqa' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: uz('gallery.next') })).not.toBeInTheDocument()
  })

  it('offers a retry when the catalog does not load', async () => {
    fetchMock.mockResolvedValue(json(503, { detail: 'queue_down' }))

    renderGallery()

    expect(await screen.findByRole('button', { name: uz('action.retry') })).toBeInTheDocument()
  })
})
