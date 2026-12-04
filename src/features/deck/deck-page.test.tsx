import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router-dom'
import { tokenStore } from '@/api/token-store'
import type { WebGeneration, WebMe } from '@/api/types'
import { I18nProvider, translate } from '@/i18n'
import { DeckPage } from './deck-page'

const uz = (key: Parameters<typeof translate>[1], args?: Parameters<typeof translate>[2]) =>
  translate('uz', key, args)

const json = (status: number, body: unknown) =>
  new Response(body === null ? null : JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })

const me: WebMe = {
  id: 7,
  first_name: 'Jasur',
  username: null,
  language: 'uz',
  role: 'talaba',
  balance: 5000,
  cashback: 1000,
  profile: { full_name: 'Karimov Jasur' },
  profile_fields: ['full_name', 'university'],
}

const base: WebGeneration = {
  id: 'deck-1',
  status: 'running',
  topic: 'Fotosintez',
  purpose: 'erkin',
  language: 'uz',
  slide_count: 10,
  slide_max: 14,
  template: 'halqa',
  charge: 14000,
  skeleton: null,
  progress: { step: 'step_planning', titles: ['Kirish', 'Fotosintez nima'] },
  error_kind: null,
  has_file: false,
  created_at: '2026-11-19T10:00:00Z',
}

const outline: WebGeneration = {
  ...base,
  status: 'outline_ready',
  progress: { step: 'outline_ready' },
  skeleton: {
    topic: 'Fotosintez',
    slides: ['Titul', 'Kirish', 'Fotosintez nima', 'Xulosa'].map((title) => ({
      title,
      point: '',
      kinds: [],
      fact_ids: [],
    })),
  },
}

const shelfDeck = {
  id: 'deck-1',
  topic: 'Fotosintez',
  purpose: 'himoya_bmi',
  language: 'uz',
  slide_count: 10,
  template: 'halqa',
  output_format: 'pptx',
  hand_edited: false,
  created_at: '2026-11-19T10:00:00Z',
}

const gallery = {
  purpose: 'erkin',
  categories: [
    { key: 'minimal', templates: ['halqa', 'nur'] },
    { key: 'ilmiy', templates: ['grafik'] },
  ],
  pictures: {
    halqa: '/api/v1/templates/halqa.jpg?v=1',
    nur: '/api/v1/templates/nur.jpg?v=1',
    grafik: '/api/v1/templates/grafik.jpg?v=1',
  },
}

const pricing = {
  per_slide_price: 1000,
  min_slide_count: 6,
  max_slide_count: 24,
  default_slide_count: 12,
  tiers: [],
  ai_images_price: 0,
}

interface Call {
  path: string
  method: string
  body: unknown
}

const fetchMock = vi.fn<typeof fetch>()
let calls: Call[] = []

function serve(routes: Record<string, (call: Call) => Response>) {
  const all: Record<string, (call: Call) => Response> = {
    'GET /me': () => json(200, me),
    'GET /pricing': () => json(200, pricing),
    'GET /templates': () => json(200, gallery),
    ...routes,
  }
  fetchMock.mockImplementation(async (input, init) => {
    const url = new URL(String(input), 'http://localhost')
    const path = url.pathname.replace('/api/v1', '')
    const method = init?.method ?? 'GET'
    const raw = init?.body
    const call = { path, method, body: typeof raw === 'string' ? JSON.parse(raw) : raw }
    calls.push(call)
    const handler = all[`${method} ${path}`]
    return handler ? handler(call) : json(404, { detail: 'not_found' })
  })
}

const sent = (method: string, path: string) =>
  calls.filter((call) => call.method === method && call.path === path)

function renderDeck(id = 'deck-1') {
  const router = createMemoryRouter(
    [
      { path: '/taqdimot/:id', element: <DeckPage /> },
      { path: '/', element: <p>create page</p> },
    ],
    { initialEntries: [`/taqdimot/${id}`] },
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

beforeEach(() => {
  localStorage.clear()
  localStorage.setItem('taqdimchi.language', 'uz')
  tokenStore.set({ access_token: 'a', refresh_token: 'r', expires_in: 900 })
  calls = []
  fetchMock.mockReset()
  vi.stubGlobal('fetch', fetchMock)
})

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

describe('DeckPage', () => {
  it('shows titles while the plan is written, then the plan, the design and the approval', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    let deck: WebGeneration = base
    serve({
      'GET /decks/deck-1': () => json(200, deck),
      'POST /decks/deck-1/approve': () => {
        deck = { ...base, status: 'queued', progress: { step: 'queued' } }
        return json(200, deck)
      },
    })
    renderDeck()

    expect(await screen.findByText('Fotosintez nima')).toBeInTheDocument()
    expect(screen.getByRole('status')).toHaveTextContent(uz('step.step_planning'))
    expect(screen.getByRole('button', { name: uz('deck.planWriting') })).toBeDisabled()
    expect(screen.queryByRole('button', { name: uz('deck.chooseDesign') })).not.toBeInTheDocument()

    deck = outline
    await act(() => vi.advanceTimersByTimeAsync(2100))
    expect(await screen.findByDisplayValue('Xulosa')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: uz('deck.chooseDesign') }))
    const choices = await screen.findByRole('radiogroup', { name: uz('deck.designTitle') })
    // Buyurtmadagi shablon tanlangan holda ochiladi.
    expect(within(choices).getByRole('radio', { name: 'Halqa' })).toBeChecked()
    fireEvent.click(within(choices).getByRole('radio', { name: 'Nur' }))

    fireEvent.click(screen.getByRole('button', { name: /Tayyorlash/ }))
    expect(await screen.findByText(uz('deck.workingTitle'))).toBeInTheDocument()
    expect(sent('POST', '/decks/deck-1/approve')[0]!.body).toEqual({ template: 'nur' })
  })

  it('edits the plan, keeps the cover in place and saves it before the design (#314)', async () => {
    const edited: WebGeneration = { ...outline, charge: 18000, slide_count: 5 }
    serve({
      'GET /decks/deck-1': () => json(200, { ...outline, fixed_slides: [0] }),
      'PUT /decks/deck-1/plan': () => json(200, edited),
      'POST /decks/deck-1/approve': () => json(200, { ...base, status: 'queued' }),
    })
    renderDeck()

    const plan = await screen.findByRole('list', { name: uz('deck.planList') })
    // Muqova (fixed_slides) — matn, maydon emas; uning ostidagi qatorda "yuqoriga" yoʻq.
    expect(within(plan).getByText('Titul')).toBeInTheDocument()
    expect(
      within(plan).queryByRole('textbox', { name: uz('deck.planSlideTitle', { n: 1 }) }),
    ).toBeNull()
    expect(within(plan).queryByRole('button', { name: uz('deck.planMoveUp', { n: 2 }) })).toBeNull()

    fireEvent.change(
      within(plan).getByRole('textbox', { name: uz('deck.planSlideTitle', { n: 3 }) }),
      {
        target: { value: '  Yorugʻlik bosqichi ' },
      },
    )
    fireEvent.click(within(plan).getByRole('button', { name: uz('deck.planMoveUp', { n: 3 }) }))
    fireEvent.click(screen.getByRole('button', { name: uz('deck.planAdd') }))
    expect(
      within(plan).getByRole('textbox', { name: uz('deck.planSlideTitle', { n: 5 }) }),
    ).toHaveValue(uz('deck.planNewSlide'))

    fireEvent.click(screen.getByRole('button', { name: uz('deck.chooseDesign') }))
    expect(
      await screen.findByRole('radiogroup', { name: uz('deck.designTitle') }),
    ).toBeInTheDocument()
    expect(sent('PUT', '/decks/deck-1/plan')[0]!.body).toEqual({
      slides: [
        { index: 0, title: 'Titul' },
        { index: 2, title: 'Yorugʻlik bosqichi' },
        { index: 1, title: 'Kirish' },
        { index: 3, title: 'Xulosa' },
        { index: null, title: uz('deck.planNewSlide') },
      ],
    })
    // Dizayn ekrani qayta hisoblangan narxni koʻradi; tasdiqlashga reja qayta ketmaydi.
    expect(screen.getAllByText('18 000 soʻm').length).toBeGreaterThan(0)
    fireEvent.click(screen.getByRole('button', { name: /Tayyorlash/ }))
    await waitFor(() => expect(sent('POST', '/decks/deck-1/approve')).toHaveLength(1))
    expect(sent('POST', '/decks/deck-1/approve')[0]!.body).not.toHaveProperty('slides')
  })

  it('removes a slide with a 5 s undo and skips saving an untouched plan', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    serve({ 'GET /decks/deck-1': () => json(200, outline) })
    renderDeck()

    const plan = await screen.findByRole('list', { name: uz('deck.planList') })
    fireEvent.click(within(plan).getByRole('button', { name: uz('deck.planRemove', { n: 2 }) }))
    expect(within(plan).queryByDisplayValue('Kirish')).toBeNull()
    const toast = screen.getByText(uz('deck.planRemoved', { title: 'Kirish' }))
    fireEvent.click(screen.getByRole('button', { name: uz('deck.planUndo') }))
    expect(within(plan).getByDisplayValue('Kirish')).toBeInTheDocument()
    expect(toast).not.toBeInTheDocument()

    fireEvent.click(within(plan).getByRole('button', { name: uz('deck.planRemove', { n: 4 }) }))
    await act(() => vi.advanceTimersByTimeAsync(5100))
    expect(screen.queryByRole('button', { name: uz('deck.planUndo') })).toBeNull()

    // Boʻsh sarlavha bilan davom etib boʻlmaydi.
    const title = within(plan).getByRole('textbox', { name: uz('deck.planSlideTitle', { n: 1 }) })
    fireEvent.change(title, { target: { value: ' ' } })
    expect(screen.getByRole('button', { name: uz('deck.chooseDesign') })).toBeDisabled()
    fireEvent.change(title, { target: { value: 'Titul' } })
    fireEvent.click(within(plan).getByRole('button', { name: uz('deck.planRemove', { n: 3 }) }))
    fireEvent.click(screen.getByRole('button', { name: uz('deck.planUndo') }))
    vi.useRealTimers()
  })

  it('words a refused save, and opens the design without saving an untouched plan', async () => {
    serve({
      'GET /decks/deck-1': () => json(200, outline),
      'PUT /decks/deck-1/plan': () => json(422, { detail: 'bad_request' }),
    })
    renderDeck()

    const plan = await screen.findByRole('list', { name: uz('deck.planList') })
    fireEvent.click(within(plan).getByRole('button', { name: uz('deck.planRemove', { n: 2 }) }))
    fireEvent.click(screen.getByRole('button', { name: uz('deck.chooseDesign') }))
    expect(await screen.findByRole('alert')).toHaveTextContent(uz('refusal.bad_request'))
    expect(screen.queryByRole('radiogroup', { name: uz('deck.designTitle') })).toBeNull()

    fireEvent.click(screen.getByRole('button', { name: uz('deck.planUndo') }))
    fireEvent.click(screen.getByRole('button', { name: uz('deck.chooseDesign') }))
    expect(
      await screen.findByRole('radiogroup', { name: uz('deck.designTitle') }),
    ).toBeInTheDocument()
    expect(sent('PUT', '/decks/deck-1/plan')).toHaveLength(1)
  })

  it('shows what is missing when the approval runs into no_funds', async () => {
    serve({
      'GET /decks/deck-1': () => json(200, outline),
      'POST /decks/deck-1/approve': () => json(402, { detail: 'no_funds' }),
      'GET /topups/options': () =>
        json(200, {
          enabled: true,
          providers: ['payme', 'click'],
          packages: [20000, 5000, 10000],
          min_amount: 5000,
          max_amount: 500000,
        }),
    })
    renderDeck()

    fireEvent.click(await screen.findByRole('button', { name: uz('deck.chooseDesign') }))
    await screen.findByRole('radiogroup', { name: uz('deck.designTitle') })
    fireEvent.click(screen.getByRole('button', { name: /Tayyorlash/ }))

    const sheet = await screen.findByRole('dialog', { name: uz('deck.noFundsTitle') })
    // 14 000 narx − (5 000 + 1 000) = 8 000.
    expect(within(sheet).getByText(/8\s000 soʻm/)).toBeInTheDocument()
    // Shu yerning oʻzida toʻldirish: farqqa yetadigan eng kichik paket belgilangan.
    expect(await within(sheet).findByRole('radio', { name: /10\s000 soʻm/ })).toBeChecked()
    expect(within(sheet).getByText(uz('topup.enough'))).toBeInTheDocument()
    expect(
      within(sheet).getByRole('button', { name: uz('topup.payWith', { provider: 'Payme' }) }),
    ).toBeEnabled()
    // Tanlov oʻzgarmagan — tasdiqlash boʻsh tana bilan.
    expect(sent('POST', '/decks/deck-1/approve')[0]!.body).toEqual({})
  })

  it('asks for the empty title page of a defence before approving', async () => {
    const empty: WebMe = { ...me, profile: {} }
    serve({
      'GET /me': () => json(200, empty),
      'PUT /me/profile': () => json(200, me),
      'GET /decks/deck-1': () => json(200, { ...outline, purpose: 'himoya_bmi' }),
      'POST /decks/deck-1/approve': () =>
        json(200, { ...outline, purpose: 'himoya_bmi', status: 'queued' }),
    })
    renderDeck()

    fireEvent.click(await screen.findByRole('button', { name: uz('deck.chooseDesign') }))
    await screen.findByRole('radiogroup', { name: uz('deck.designTitle') })
    // Telefon xulosasi: titulsiz, jami narx.
    expect(screen.getAllByText(new RegExp(uz('deck.summaryNoTitle')))).not.toHaveLength(0)
    fireEvent.click(screen.getByRole('button', { name: /Tayyorlash.*Halqa/ }))

    const ask = await screen.findByRole('dialog', { name: uz('create.titleEmpty') })
    expect(sent('POST', '/decks/deck-1/approve')).toHaveLength(0)
    fireEvent.click(within(ask).getByRole('button', { name: uz('create.titleFill') }))

    const form = await screen.findByRole('dialog', { name: uz('profile.titleTitle') })
    fireEvent.click(within(form).getByRole('button', { name: uz('deck.saveAndMake') }))

    expect(await screen.findByText(uz('deck.workingTitle'))).toBeInTheDocument()
    expect(sent('PUT', '/me/profile')).toHaveLength(1)
    expect(sent('POST', '/decks/deck-1/approve')[0]!.body).toEqual({})
  })

  it('asks before cancelling the plan', async () => {
    serve({
      'GET /decks/deck-1': () => json(200, outline),
      'POST /decks/deck-1/cancel': () => json(200, { ...outline, status: 'cancelled' }),
    })
    renderDeck()

    fireEvent.click(
      await screen.findByRole('button', {
        // Telefon va kompyuter matni ikkalasi DOMda (CSS bilan yashiriladi).
        name: (name) => name.includes(uz('deck.cancelFree')),
      }),
    )
    expect(sent('POST', '/decks/deck-1/cancel')).toHaveLength(0)

    const sheet = await screen.findByRole('dialog', { name: uz('deck.cancelTitle') })
    fireEvent.click(within(sheet).getByRole('button', { name: uz('deck.cancelConfirm') }))

    expect(await screen.findByText('create page')).toBeInTheDocument()
    expect(sent('POST', '/decks/deck-1/cancel')).toHaveLength(1)
  })

  it('offers a free retry when the plan was kept', async () => {
    let deck: WebGeneration = {
      ...base,
      status: 'failed',
      error_kind: 'render',
      progress: { failed: 'render', outline_kept: true },
    }
    serve({
      'GET /decks/deck-1': () => json(200, deck),
      'POST /decks/deck-1/retry': () => {
        deck = { ...base, status: 'queued', progress: { step: 'queued' } }
        return json(200, deck)
      },
    })
    renderDeck()

    expect(await screen.findByText(uz('deck.failedKept'))).toBeInTheDocument()
    expect(screen.getByText(uz('deck.notCharged'))).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: uz('deck.retryFree') }))

    expect(await screen.findByText(uz('deck.workingTitle'))).toBeInTheDocument()
  })

  it('downloads the finished file with the bearer token', async () => {
    const createObjectURL = vi.fn(() => 'blob:deck')
    vi.stubGlobal('URL', Object.assign(URL, { createObjectURL, revokeObjectURL: vi.fn() }))
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})
    serve({
      'GET /decks/deck-1': () => json(200, { ...base, status: 'done', has_file: true }),
      'GET /library/deck-1/file': () =>
        new Response(new Blob(['pptx']), {
          status: 200,
          headers: { 'Content-Disposition': "attachment; filename*=UTF-8''Fotosintez.pptx" },
        }),
    })
    renderDeck()

    fireEvent.click(await screen.findByRole('button', { name: uz('library.downloadPptx') }))

    await waitFor(() => expect(click).toHaveBeenCalled())
    expect(sent('GET', '/library/deck-1/file')).toHaveLength(1)
    expect(createObjectURL).toHaveBeenCalled()
    expect(screen.getByText(/14\s000 soʻm yechildi/)).toBeInTheDocument()
    click.mockRestore()
  })

  it('waits for a lesson plan after the deck and downloads the file the chat got', async () => {
    vi.stubGlobal(
      'URL',
      Object.assign(URL, { createObjectURL: vi.fn(() => 'blob:docx'), revokeObjectURL: vi.fn() }),
    )
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})
    let written = false
    const lesson = { ...base, purpose: 'dars_maktab', status: 'done', has_file: true }
    serve({
      // Ishlanma taqdimotdan keyin yoziladi (#359): avval yoʻq, keyingi soʻrovda bor.
      'GET /decks/deck-1': () => {
        const answer = json(200, { ...lesson, has_lesson_plan: written })
        written = true
        return answer
      },
      'GET /library/deck-1/feedback': () => json(200, null),
      'GET /library/deck-1/lesson-plan': () =>
        new Response(new Blob(['docx']), {
          status: 200,
          headers: { 'Content-Disposition': "attachment; filename*=UTF-8''Fotosintez.docx" },
        }),
    })
    renderDeck()

    const card = await screen.findByRole('button', { name: uz('library.downloadLessonPlan') })
    expect(card).toBeDisabled()
    expect(screen.getByText(uz('deck.lessonPlanWriting'))).toBeInTheDocument()

    await waitFor(() => expect(card).toBeEnabled(), { timeout: 4000 })
    expect(screen.getByText(uz('deck.lessonPlanHint'))).toBeInTheDocument()
    fireEvent.click(card)

    await waitFor(() => expect(click).toHaveBeenCalled())
    expect(sent('GET', '/library/deck-1/lesson-plan')).toHaveLength(1)
    click.mockRestore()
  })

  it('offers no lesson plan outside a school lesson', async () => {
    serve({
      'GET /decks/deck-1': () => json(200, { ...base, status: 'done', has_file: true }),
      'GET /library/deck-1/feedback': () => json(200, null),
    })
    renderDeck()

    expect(await screen.findByText(uz('deck.readyTitle'))).toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: uz('library.downloadLessonPlan') }),
    ).not.toBeInTheDocument()
  })

  it('shows the slide being written on a progress bar and asks before stopping', async () => {
    serve({
      'GET /decks/deck-1': () =>
        json(200, {
          ...base,
          purpose: 'himoya_bmi',
          progress: { step: 'step_writing', slide: 7, slides: 12 },
        }),
      'POST /decks/deck-1/cancel': () => json(200, { ...base, status: 'cancelled' }),
    })
    renderDeck()

    const bar = await screen.findByRole('progressbar', { name: uz('deck.progressLabel') })
    expect(bar).toHaveAttribute(
      'aria-valuetext',
      uz('deck.progressValue', { slide: 7, slides: 12 }),
    )
    // Himoya — fayldan: "ish oʻqildi" bosqichi ham bor, u allaqachon oʻtgan.
    const phases = within(screen.getByRole('list', { name: uz('deck.phases') }))
    expect(phases.getAllByRole('listitem')).toHaveLength(5)
    expect(phases.getByText(uz('deck.phaseWritingNow', { slide: 7, slides: 12 }))).toHaveAttribute(
      'aria-current',
      'step',
    )

    fireEvent.click(screen.getByRole('button', { name: uz('deck.stop') }))
    const sheet = await screen.findByRole('dialog', { name: uz('deck.stopTitle') })
    expect(within(sheet).getByRole('button', { name: uz('deck.stopKeep') })).toBeInTheDocument()
    expect(sent('POST', '/decks/deck-1/cancel')).toHaveLength(0)
    fireEvent.click(within(sheet).getByRole('button', { name: uz('deck.stopConfirm') }))

    expect(await screen.findByText(uz('deck.cancelledTitle'))).toBeInTheDocument()
    expect(sent('POST', '/decks/deck-1/cancel')).toHaveLength(1)
  })

  it('offers free changes, a PDF and the committee questions once ready', async () => {
    let formats = ['pptx']
    vi.stubGlobal(
      'URL',
      Object.assign(URL, { createObjectURL: vi.fn(() => 'blob:pdf'), revokeObjectURL: vi.fn() }),
    )
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})
    serve({
      'GET /decks/deck-1': () =>
        json(200, { ...base, purpose: 'himoya_bmi', status: 'done', has_file: true }),
      'GET /library/deck-1/feedback': () => json(200, null),
      'GET /library/deck-1': () => json(200, { ...shelfDeck, formats }),
      'POST /library/deck-1/pdf': () => {
        // PDF allaqachon bor ekan — formats qayta oʻqiladi.
        formats = ['pptx', 'pdf']
        return json(200, { queued: false, deck_id: 'deck-1' })
      },
      'GET /library/deck-1/file': () =>
        new Response(new Blob(['pdf']), {
          status: 200,
          headers: { 'Content-Disposition': "attachment; filename*=UTF-8''Fotosintez.pdf" },
        }),
    })
    renderDeck()

    expect(
      await screen.findByRole('link', { name: new RegExp(uz('deck.editText')) }),
    ).toHaveAttribute('href', '/taqdimotlar/deck-1/tahrir')
    expect(screen.getByRole('link', { name: new RegExp(uz('deck.restyle')) })).toHaveAttribute(
      'href',
      '/taqdimotlar/deck-1/dizayn',
    )
    expect(screen.getByRole('link', { name: new RegExp(uz('library.questions')) })).toHaveAttribute(
      'href',
      '/taqdimotlar/deck-1/savollar',
    )
    expect(await screen.findByText(uz('feedback.low'))).toBeInTheDocument()

    // PPTX va PDF — yonma-yon, teng (#357).
    expect(screen.getByRole('button', { name: uz('library.downloadPptx') })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: uz('library.downloadPdf') }))
    // PDF allaqachon bor ekan — qayta bosmasdan yuklanadi.
    await waitFor(() => expect(click).toHaveBeenCalled())
    expect(sent('POST', '/library/deck-1/pdf')).toHaveLength(1)
    expect(sent('GET', '/library/deck-1/file')).toHaveLength(1)
    click.mockRestore()
  })

  it('sends the file into the Telegram chat again (#308)', async () => {
    let tries = 0
    serve({
      'GET /decks/deck-1': () => json(200, { ...base, status: 'done', has_file: true }),
      'GET /library/deck-1/feedback': () => json(200, null),
      'POST /library/deck-1/send': () => {
        tries += 1
        return tries > 1 ? json(429, { detail: 'too many' }) : json(204, null)
      },
    })
    renderDeck()

    // Telefon paneli va kompyuter kartasi — bitta soʻrov holati.
    const [first] = await screen.findAllByRole('button', { name: uz('deck.resend') })
    fireEvent.click(first!)
    expect(await screen.findAllByRole('button', { name: uz('deck.resent') })).toHaveLength(2)
    expect(sent('POST', '/library/deck-1/send')).toHaveLength(1)

    fireEvent.click(screen.getAllByRole('button', { name: uz('deck.resent') })[0]!)
    expect(await screen.findByRole('alert')).toBeInTheDocument()
  })

  it('says so when the deck is not this user’s', async () => {
    serve({})
    renderDeck('nope')

    expect(await screen.findByRole('alert')).toHaveTextContent(uz('deck.notFound'))
  })

  it('saves a score at once and asks what fell short for 1–4 (W_Fikr)', async () => {
    let held: unknown = null
    serve({
      'GET /decks/deck-1': () => json(200, { ...base, status: 'done', has_file: true }),
      'GET /library/deck-1/feedback': () => json(200, held),
      'GET /feedback/reasons': () => json(200, { reasons: ['design', 'facts', 'mystery'] }),
      'PUT /library/deck-1/feedback': (call) => {
        held = call.body
        return json(200, held)
      },
    })
    renderDeck()

    fireEvent.click(await screen.findByRole('radio', { name: uz('feedback.score', { score: 3 }) }))

    const dialog = await screen.findByRole('dialog', { name: uz('feedback.disliked') })
    expect(sent('PUT', '/library/deck-1/feedback')[0]?.body).toEqual({
      score: 3,
      reasons: [],
      comment: null,
    })
    expect(within(dialog).getByText(uz('feedback.yourScore', { score: 3 }))).toBeInTheDocument()
    // Notanish sabab kaliti xom chiqmaydi.
    expect(within(dialog).queryByText('mystery')).toBeNull()

    const send = within(dialog).getByRole('button', { name: uz('feedback.send') })
    expect(send).toBeDisabled()
    fireEvent.click(
      await within(dialog).findByRole('button', { name: uz('feedback.reason.facts') }),
    )
    fireEvent.change(within(dialog).getByLabelText(uz('feedback.comment')), {
      target: { value: ' 4-slayd ' },
    })
    fireEvent.click(send)

    expect(await within(dialog).findByText(uz('feedback.thanksText'))).toBeInTheDocument()
    expect(sent('PUT', '/library/deck-1/feedback')[1]?.body).toEqual({
      score: 3,
      reasons: ['facts'],
      comment: '4-slayd',
    })
    expect(screen.getByRole('radio', { name: uz('feedback.score', { score: 3 }) })).toHaveAttribute(
      'aria-checked',
      'true',
    )
  })

  it('keeps no reasons for a 5', async () => {
    serve({
      'GET /decks/deck-1': () => json(200, { ...base, status: 'done', has_file: true }),
      'GET /library/deck-1/feedback': () =>
        json(200, { score: 2, reasons: ['design'], comment: 'eski' }),
      'PUT /library/deck-1/feedback': (call) => json(200, call.body),
    })
    renderDeck()

    fireEvent.click(await screen.findByRole('radio', { name: uz('feedback.score', { score: 5 }) }))

    expect(await screen.findByText(uz('feedback.thanksShort'))).toBeInTheDocument()
    expect(sent('PUT', '/library/deck-1/feedback')[0]?.body).toEqual({
      score: 5,
      reasons: [],
      comment: 'eski',
    })
    expect(screen.queryByRole('dialog')).toBeNull()
  })
})
