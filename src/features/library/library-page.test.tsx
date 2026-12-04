import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { createMemoryRouter, RouterProvider, useLocation } from 'react-router-dom'
import { tokenStore } from '@/api/token-store'
import type { WebDeck, WebLibrary, WebMe } from '@/api/types'
import { I18nProvider, translate } from '@/i18n'
import { LibraryDeckPage } from './library-deck-page'
import { LibraryPage } from './library-page'
import { QuestionsPage } from './questions-page'
import { RestylePage } from './restyle-page'

const uz = (key: Parameters<typeof translate>[1], args?: Parameters<typeof translate>[2]) =>
  translate('uz', key, args)

const json = (status: number, body: unknown) =>
  new Response(body === null ? null : JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })

const deck: WebDeck = {
  id: 'deck-1',
  topic: 'Fotosintez jarayoni',
  purpose: 'himoya_bmi',
  language: 'uz',
  slide_count: 12,
  template: 'halqa',
  output_format: 'pptx',
  formats: ['pptx'],
  hand_edited: true,
  created_at: '2026-11-18T10:00:00Z',
}

const shelf = (decks: WebDeck[], page = 0, pages = 1): WebLibrary => ({
  decks,
  page,
  pages,
  total: decks.length + page * 10,
  in_progress: [],
})

const me: WebMe = {
  id: 7,
  first_name: 'Jasur',
  username: null,
  language: 'uz',
  role: 'talaba',
  balance: 0,
  cashback: 0,
  profile: {},
  profile_fields: [],
}

const purposes = {
  purposes: [
    ['himoya_bmi', 'talaba'],
    ['himoya_kurs', 'talaba'],
    ['topshiriq', 'talaba'],
    ['dars_maktab', 'oqituvchi'],
    ['erkin', null],
  ].map(([key, role]) => ({ key, role })),
}

const gallery = {
  purpose: 'himoya_bmi',
  categories: [{ key: 'minimal', templates: ['halqa', 'nur'] }],
  pictures: {
    halqa: '/api/v1/templates/halqa.jpg?v=1',
    nur: '/api/v1/templates/nur.jpg?v=1',
  },
}

interface Call {
  path: string
  search: URLSearchParams
  method: string
  body: unknown
}

const fetchMock = vi.fn<typeof fetch>()
let calls: Call[] = []

function serve(routes: Record<string, (call: Call) => Response>) {
  const all: Record<string, (call: Call) => Response> = {
    'GET /library': () => json(200, shelf([deck])),
    'GET /library/deck-1': () => json(200, deck),
    'GET /me': () => json(200, me),
    'GET /purposes': () => json(200, purposes),
    'GET /templates': () => json(200, gallery),
    ...routes,
  }
  fetchMock.mockImplementation(async (input, init) => {
    const url = new URL(String(input), 'http://localhost')
    const path = url.pathname.replace('/api/v1', '')
    const method = init?.method ?? 'GET'
    const raw = init?.body
    const call = {
      path,
      search: url.searchParams,
      method,
      body: typeof raw === 'string' ? JSON.parse(raw) : raw,
    }
    calls.push(call)
    const handler = all[`${method} ${path}`]
    return handler ? handler(call) : json(404, { detail: 'not_found' })
  })
}

const sent = (method: string, path: string) =>
  calls.filter((call) => call.method === method && call.path === path)

function Where() {
  const location = useLocation()
  return <p>at {location.pathname}</p>
}

function renderAt(entry: string) {
  const router = createMemoryRouter(
    [
      { path: '/taqdimotlar', element: <LibraryPage /> },
      { path: '/taqdimotlar/:id', element: <LibraryDeckPage /> },
      { path: '/taqdimotlar/:id/dizayn', element: <RestylePage /> },
      { path: '/taqdimotlar/:id/savollar', element: <QuestionsPage /> },
      { path: '*', element: <Where /> },
    ],
    { initialEntries: [entry] },
  )
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(
    <I18nProvider>
      <QueryClientProvider client={client}>
        <RouterProvider router={router} />
      </QueryClientProvider>
    </I18nProvider>,
  )
  return router
}

beforeEach(() => {
  localStorage.clear()
  localStorage.setItem('taqdimchi.language', 'uz')
  tokenStore.set({ access_token: 'a', refresh_token: 'r', expires_in: 900 })
  calls = []
  fetchMock.mockReset()
  vi.stubGlobal('fetch', fetchMock)
  vi.spyOn(window, 'scrollTo').mockImplementation(() => undefined)
})

describe('LibraryPage', () => {
  it('lists decks from page 0 with their meta', async () => {
    serve({})
    renderAt('/taqdimotlar')
    expect(await screen.findAllByText('Fotosintez jarayoni')).not.toHaveLength(0)
    expect(sent('GET', '/library')[0]?.search.get('page')).toBe('0')
    expect(screen.getByText(uz('library.handEdited'))).toBeInTheDocument()
  })

  it('maps ?sahifa= (from 1) to the backend page (from 0) and pages on', async () => {
    serve({
      'GET /library': (call) => json(200, shelf([deck], Number(call.search.get('page')), 3)),
    })
    renderAt('/taqdimotlar?sahifa=2')
    const pager = await screen.findByRole('navigation', { name: uz('library.pages') })
    expect(sent('GET', '/library')[0]?.search.get('page')).toBe('1')
    expect(within(pager).getByRole('button', { name: '2' })).toHaveAttribute('aria-current', 'page')
    fireEvent.click(within(pager).getByRole('button', { name: '3' }))
    await waitFor(() => expect(sent('GET', '/library').at(-1)?.search.get('page')).toBe('2'))
  })

  it('shows the empty state with one way forward', async () => {
    serve({ 'GET /library': () => json(200, shelf([])) })
    renderAt('/taqdimotlar')
    expect(await screen.findByText(uz('library.emptyTitle'))).toBeInTheDocument()
    expect(screen.getByRole('link', { name: uz('library.emptyAction') })).toHaveAttribute(
      'href',
      '/',
    )
    expect(screen.queryByRole('searchbox')).not.toBeInTheDocument()
  })

  it('searches by topic once typing stops, from the first page', async () => {
    serve({})
    renderAt('/taqdimotlar?sahifa=2')
    const box = await screen.findByRole('searchbox', { name: uz('library.search') })
    fireEvent.change(box, { target: { value: 'foto' } })
    fireEvent.change(box, { target: { value: 'fotosin' } })
    await waitFor(() => expect(sent('GET', '/library').at(-1)?.search.get('q')).toBe('fotosin'))
    expect(sent('GET', '/library').at(-1)?.search.get('page')).toBe('0')
    // Oraliq "foto" soʻrovga aylanmadi.
    expect(sent('GET', '/library').some((call) => call.search.get('q') === 'foto')).toBe(false)
  })

  it('filters by the role’s genres, defences as one chip', async () => {
    serve({})
    renderAt('/taqdimotlar')
    const chips = await screen.findByRole('group', { name: uz('library.filter') })
    expect(within(chips).getByRole('button', { name: 'Hammasi · 1' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    // Oʻqituvchi janri talabaga koʻrsatilmaydi.
    await within(chips).findByRole('button', { name: uz('purpose.topshiriq') })
    expect(within(chips).queryByRole('button', { name: uz('purpose.dars_maktab') })).toBeNull()

    fireEvent.click(within(chips).getByRole('button', { name: uz('library.defences') }))
    await waitFor(() =>
      expect(sent('GET', '/library').at(-1)?.search.getAll('purpose')).toEqual([
        'himoya_bmi',
        'himoya_kurs',
        'himoya_magistr',
      ]),
    )
  })

  it('offers to clear the filters when nothing is left', async () => {
    serve({
      'GET /library': (call) => json(200, shelf(call.search.get('q') ? [] : [deck])),
    })
    renderAt('/taqdimotlar?q=yoq')
    fireEvent.click(await screen.findByRole('button', { name: uz('library.clearFilters') }))
    expect(await screen.findAllByText('Fotosintez jarayoni')).not.toHaveLength(0)
    expect(screen.getByRole('searchbox')).toHaveValue('')
  })

  it('leads each deck in progress to its own page', async () => {
    serve({
      'GET /library': () =>
        json(200, {
          ...shelf([deck]),
          in_progress: [
            {
              id: 'deck-9',
              topic: 'Raqamli marketing',
              purpose: 'erkin',
              status: 'running',
              progress: { step: 'step_writing' },
              created_at: '2026-11-20T10:00:00Z',
            },
          ],
        }),
    })
    renderAt('/taqdimotlar')
    const banner = await screen.findByRole('link', {
      name: new RegExp(uz('library.inProgress', { topic: 'Raqamli marketing' })),
    })
    expect(banner).toHaveAttribute('href', '/taqdimot/deck-9')
    expect(banner).toHaveTextContent(uz('step.step_writing'))
  })

  it('asks before hiding a deck, then reloads the list', async () => {
    let decks = [deck]
    serve({
      'GET /library': () => json(200, shelf(decks)),
      'DELETE /library/deck-1': () => {
        decks = []
        return json(204, null)
      },
    })
    renderAt('/taqdimotlar')
    fireEvent.click(await screen.findByRole('button', { name: uz('library.remove') }))
    expect(sent('DELETE', '/library/deck-1')).toHaveLength(0)
    fireEvent.click(await screen.findByRole('button', { name: uz('library.removeConfirm') }))
    expect(await screen.findByText(uz('library.emptyTitle'))).toBeInTheDocument()
    expect(sent('DELETE', '/library/deck-1')).toHaveLength(1)
  })

  it('shows a retry on a failed load', async () => {
    serve({ 'GET /library': () => json(503, { detail: 'queue_down' }) })
    renderAt('/taqdimotlar')
    expect(await screen.findByText(uz('refusal.queue_down'))).toBeInTheDocument()
    expect(screen.getByRole('button', { name: uz('action.retry') })).toBeInTheDocument()
  })
})

describe('LibraryDeckPage', () => {
  it('makes the PDF on the first press and downloads it once it arrives (#327, #357)', async () => {
    // Navbatga qoʻyilgach birinchi oʻqishda hali yoʻq, ikkinchisida (3 s dan keyin) tayyor.
    let reads: number | null = null
    serve({
      'GET /library/deck-1': () => {
        if (reads !== null) reads += 1
        return json(
          200,
          reads !== null && reads >= 2 ? { ...deck, formats: ['pptx', 'pdf'] } : deck,
        )
      },
      'POST /library/deck-1/pdf': () => {
        reads = 0
        return json(200, { queued: true, deck_id: 'deck-1' })
      },
      'GET /library/deck-1/file': () =>
        new Response(new Blob(['pdf']), {
          status: 200,
          headers: { 'Content-Disposition': "attachment; filename*=UTF-8''Fotosintez.pdf" },
        }),
    })
    vi.stubGlobal(
      'URL',
      Object.assign(URL, { createObjectURL: vi.fn(() => 'blob:pdf'), revokeObjectURL: vi.fn() }),
    )
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})
    const router = renderAt('/taqdimotlar/deck-1')

    expect(
      await screen.findByRole('button', { name: uz('library.downloadPptx') }),
    ).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: uz('library.downloadPdf') }))
    expect(await screen.findByRole('button', { name: uz('library.pdfMakingShort') })).toBeDisabled()
    // Ikkinchi bosish shart emas — kelishi bilan oʻzi yuklanadi.
    await waitFor(() => expect(click).toHaveBeenCalledTimes(1), { timeout: 5000 })
    expect(sent('GET', '/library/deck-1/file').at(-1)?.search.get('format')).toBe('pdf')
    expect(sent('POST', '/library/deck-1/pdf')).toHaveLength(1)
    // Versiya emas, fayl — sahifa oʻzgarmaydi.
    expect(router.state.location.pathname).toBe('/taqdimotlar/deck-1')
    click.mockRestore()
  })

  it('downloads an existing PDF at once, without ordering it again', async () => {
    serve({
      'GET /library/deck-1': () => json(200, { ...deck, formats: ['pptx', 'pdf'] }),
      'GET /library/deck-1/file': () => new Response(new Blob(['pdf']), { status: 200 }),
    })
    vi.stubGlobal(
      'URL',
      Object.assign(URL, { createObjectURL: vi.fn(() => 'blob:pdf'), revokeObjectURL: vi.fn() }),
    )
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})
    renderAt('/taqdimotlar/deck-1')
    fireEvent.click(await screen.findByRole('button', { name: uz('library.downloadPdf') }))
    await waitFor(() => expect(click).toHaveBeenCalled())
    expect(sent('POST', '/library/deck-1/pdf')).toHaveLength(0)
    click.mockRestore()
  })

  it('says so when there is nothing to convert', async () => {
    serve({ 'POST /library/deck-1/pdf': () => json(200, { queued: false }) })
    renderAt('/taqdimotlar/deck-1')
    fireEvent.click(await screen.findByRole('button', { name: uz('library.downloadPdf') }))
    expect(await screen.findByText(uz('library.pdfSame'))).toBeInTheDocument()
  })

  it('offers the defence questions only for a defence', async () => {
    serve({})
    renderAt('/taqdimotlar/deck-1')
    expect(await screen.findByRole('link', { name: uz('library.questions') })).toHaveAttribute(
      'href',
      '/taqdimotlar/deck-1/savollar',
    )
  })

  it('downloads a lesson’s plan, the file the chat got (#359)', async () => {
    serve({
      'GET /library/deck-1': () =>
        json(200, { ...deck, purpose: 'ochiq_dars', has_lesson_plan: true }),
      'GET /library/deck-1/lesson-plan': () => new Response(new Blob(['docx']), { status: 200 }),
    })
    vi.stubGlobal(
      'URL',
      Object.assign(URL, { createObjectURL: vi.fn(() => 'blob:docx'), revokeObjectURL: vi.fn() }),
    )
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})
    renderAt('/taqdimotlar/deck-1')
    fireEvent.click(await screen.findByRole('button', { name: uz('library.downloadLessonPlan') }))
    await waitFor(() => expect(click).toHaveBeenCalled())
    expect(sent('GET', '/library/deck-1/lesson-plan')).toHaveLength(1)
    click.mockRestore()
  })

  it('offers no lesson plan to a lesson that has none', async () => {
    serve({
      'GET /library/deck-1': () =>
        json(200, { ...deck, purpose: 'ochiq_dars', has_lesson_plan: false }),
    })
    renderAt('/taqdimotlar/deck-1')
    expect(await screen.findByRole('button', { name: uz('library.downloadPdf') })).toBeVisible()
    expect(
      screen.queryByRole('button', { name: uz('library.downloadLessonPlan') }),
    ).not.toBeInTheDocument()
  })

  it('says a missing deck is missing', async () => {
    serve({ 'GET /library/deck-1': () => json(404, { detail: 'not_found' }) })
    renderAt('/taqdimotlar/deck-1')
    expect(await screen.findByText(uz('deck.notFound'))).toBeInTheDocument()
  })
})

describe('RestylePage', () => {
  it('redraws in the picked template, free', async () => {
    serve({ 'POST /library/deck-1/restyle': () => json(200, { queued: true, deck_id: 'deck-3' }) })
    const router = renderAt('/taqdimotlar/deck-1/dizayn')
    const make = await screen.findByRole('button', { name: new RegExp(uz('restyle.make')) })
    expect(make).toBeDisabled()
    fireEvent.click(await screen.findByRole('radio', { name: 'Nur' }))
    fireEvent.click(make)
    await waitFor(() => expect(router.state.location.pathname).toBe('/taqdimot/deck-3'))
    expect(sent('POST', '/library/deck-1/restyle')[0]?.body).toEqual({ template: 'nur' })
  })

  it('opens the version the deck already has in that template', async () => {
    serve({ 'POST /library/deck-1/restyle': () => json(200, { queued: false, deck_id: 'deck-0' }) })
    const router = renderAt('/taqdimotlar/deck-1/dizayn')
    fireEvent.click(await screen.findByRole('radio', { name: 'Nur' }))
    fireEvent.click(await screen.findByRole('button', { name: new RegExp(uz('restyle.make')) }))
    await waitFor(() => expect(router.state.location.pathname).toBe('/taqdimot/deck-0'))
  })
})

describe('QuestionsPage', () => {
  it('shows the first answer and opens another on click', async () => {
    serve({
      'GET /library/deck-1/questions': () =>
        json(200, {
          questions: [
            { question: 'Nega bu mavzu?', answer: 'Dolzarb.' },
            { question: 'Natija qanday?', answer: 'Yaxshi.' },
          ],
        }),
    })
    renderAt('/taqdimotlar/deck-1/savollar')
    expect(await screen.findByText('Dolzarb.')).toBeInTheDocument()
    expect(screen.queryByText('Yaxshi.')).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: /Natija qanday/ }))
    expect(screen.getByText('Yaxshi.')).toBeInTheDocument()
  })
})
