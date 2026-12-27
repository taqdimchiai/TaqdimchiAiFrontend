import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router-dom'
import { tokenStore } from '@/api/token-store'
import type { WebMe } from '@/api/types'
import { I18nProvider, translate } from '@/i18n'
import { CreatePage } from './create-page'

const uz = (key: Parameters<typeof translate>[1], args?: Parameters<typeof translate>[2]) =>
  translate('uz', key, args)

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })

const me: WebMe = {
  id: 7,
  first_name: 'Jasur',
  username: null,
  language: 'uz',
  role: 'talaba',
  balance: 20000,
  cashback: 0,
  profile: {},
  profile_fields: ['full_name', 'university', 'group', 'supervisor'],
  required_channels: ['@taqdimchi'],
}

const pricing = {
  per_slide_price: 1000,
  min_slide_count: 6,
  max_slide_count: 24,
  default_slide_count: 12,
  tiers: [
    { min_slides: 6, max_slides: 9, price: 9000 },
    { min_slides: 10, max_slides: 14, price: 14000 },
  ],
  ai_images_price: 0,
}

const purposes = {
  purposes: [
    { key: 'himoya_bmi', role: 'talaba' },
    { key: 'topshiriq', role: 'talaba' },
    { key: 'dars_maktab', role: 'oqituvchi' },
    { key: 'erkin', role: null },
  ],
}

interface Call {
  url: string
  method: string
  body: unknown
  headers: Headers
}

const fetchMock = vi.fn<typeof fetch>()
let calls: Call[] = []
let routes: Record<string, (call: Call) => Response> = {}

function serve(extra: Record<string, (call: Call) => Response> = {}) {
  routes = {
    'GET /me': () => json(200, me),
    'GET /pricing': () => json(200, pricing),
    'GET /purposes': () => json(200, purposes),
    'POST /topics/check': (call) =>
      json(200, { topic: (call.body as { text: string }).text, outcome: 'topic' }),
    'POST /decks': () => json(201, { id: 'deck-1', status: 'queued' }),
    ...extra,
  }
  fetchMock.mockImplementation(async (input, init) => {
    const url = new URL(String(input), 'http://localhost')
    const path = url.pathname.replace('/api/v1', '')
    const method = init?.method ?? 'GET'
    const raw = init?.body
    const call: Call = {
      url: url.pathname + url.search,
      method,
      body: typeof raw === 'string' ? JSON.parse(raw) : raw,
      headers: new Headers(init?.headers),
    }
    calls.push(call)
    const handler = routes[`${method} ${path}`]
    return handler ? handler(call) : json(404, { detail: 'not_found' })
  })
}

const sent = (key: string) => calls.filter((call) => `${call.method} ${call.url}`.startsWith(key))

function renderCreate() {
  const router = createMemoryRouter(
    [
      { path: '/', element: <CreatePage /> },
      { path: '/taqdimot/:id', element: <p>deck page</p> },
    ],
    { initialEntries: ['/'] },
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

/** «Davom etish» (kompyuter) va «Keyingi savol» (telefon) ikkalasi DOM da — birinchisi yetadi. */
const first = (role: string, name: string | RegExp) => screen.getAllByRole(role, { name })[0]!

async function pickPurpose(label: string) {
  const radio = await screen.findByRole('radio', { name: new RegExp(label) })
  fireEvent.click(radio)
}

async function writeTopic(text: string) {
  const topic = await screen.findByRole('textbox', { name: uz('create.topicLabel') })
  fireEvent.change(topic, { target: { value: text } })
  fireEvent.click(first('button', uz('create.next')))
}

async function pickSize(name: RegExp) {
  fireEvent.click(await screen.findByRole('radio', { name }))
  await screen.findByRole('heading', { name: uz('create.summaryTitle') })
}

const orderSent = () => sent('POST /api/v1/decks')[0]!.body as Record<string, unknown>
const total = () => screen.getByText(uz('create.total')).nextSibling

beforeEach(() => {
  localStorage.clear()
  localStorage.setItem('taqdimchi.language', 'uz')
  tokenStore.set({ access_token: 'a', refresh_token: 'r', expires_in: 900 })
  calls = []
  fetchMock.mockReset()
  vi.stubGlobal('fetch', fetchMock)
})

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('CreatePage', () => {
  it('asks purpose, topic and size, then orders the deck from the summary', async () => {
    serve()
    renderCreate()

    expect(
      (await screen.findAllByText(uz('create.question', { n: 1, total: 3 })))[0],
    ).toBeInTheDocument()
    await pickPurpose(uz('purpose.erkin'))
    await writeTopic(' Fotosintez jarayoni ')

    expect(
      (await screen.findAllByText(uz('create.question', { n: 3, total: 3 })))[0],
    ).toBeInTheDocument()
    expect(sent('POST /api/v1/topics/check')).toHaveLength(1)
    // Oldingi javoblar pillʼ boʻlib turadi.
    expect(screen.getByRole('button', { name: 'Fotosintez jarayoni' })).toBeInTheDocument()
    await pickSize(/10–14 slayd.*14\s000 soʻm/)

    expect(screen.getByText(uz('create.answerTopic'))).toBeInTheDocument()
    expect(total()).toHaveTextContent(/14\s000 soʻm/)

    fireEvent.click(screen.getByRole('button', { name: uz('create.submit') }))
    expect(await screen.findByText('deck page')).toBeInTheDocument()
    // Bir xil matn ikkinchi marta tekshirilmaydi.
    expect(sent('POST /api/v1/topics/check')).toHaveLength(1)
    expect(orderSent()).toEqual({
      topic: 'Fotosintez jarayoni',
      purpose: 'erkin',
      grade: null,
      language: 'uz',
      slide_count: 10,
      source_id: null,
    })
    expect(localStorage.getItem('taqdimchi.createDraft.7')).toBeNull()
  })

  it('sends the extra settings chosen on the summary', async () => {
    serve({ 'GET /pricing': () => json(200, { ...pricing, ai_images_price: 3000 }) })
    renderCreate()

    await pickPurpose(uz('purpose.erkin'))
    await writeTopic('Quyosh tizimi')
    await pickSize(/6–9 slayd/)

    fireEvent.click(screen.getByRole('button', { name: new RegExp(uz('create.extra')) }))
    fireEvent.click(screen.getByRole('button', { name: new RegExp(uz('create.languageTitle')) }))
    fireEvent.click(screen.getByRole('radio', { name: new RegExp(uz('deckLang.en')) }))
    // Tanlov oynani yopadi va maydonda koʻrinadi.
    expect(screen.queryByRole('radio', { name: new RegExp(uz('deckLang.en')) })).toBeNull()
    expect(
      screen.getByRole('button', { name: `${uz('create.languageTitle')} ${uz('deckLang.en')}` }),
    ).toBeInTheDocument()
    fireEvent.click(screen.getByRole('radio', { name: uz('density.batafsil') }))
    fireEvent.click(screen.getByRole('switch', { name: uz('deck.aiImages') }))
    expect(total()).toHaveTextContent(/12\s000 soʻm/)

    fireEvent.click(screen.getByRole('button', { name: uz('create.submit') }))
    expect(await screen.findByText('deck page')).toBeInTheDocument()
    expect(orderSent()).toMatchObject({
      language: 'en',
      density: 'batafsil',
      ai_images: true,
      slide_count: 6,
    })
  })

  it('stops once on a refused topic and lets the same text through the second time', async () => {
    serve({
      'POST /topics/check': () => json(200, { topic: '', outcome: 'refused' }),
    })
    renderCreate()

    await pickPurpose(uz('purpose.erkin'))
    await writeTopic('salom, qalaysan')
    expect(await screen.findByText(uz('create.topicRefused'))).toBeInTheDocument()

    fireEvent.click(first('button', uz('create.next')))
    await pickSize(/6–9 slayd/)
    fireEvent.click(screen.getByRole('button', { name: uz('create.submit') }))
    expect(await screen.findByText('deck page')).toBeInTheDocument()
    expect(orderSent().topic).toBe('salom, qalaysan')
    expect(sent('POST /api/v1/topics/check')).toHaveLength(1)
  })

  it('orders the trimmed topic the check answers', async () => {
    serve({
      'POST /topics/check': () => json(200, { topic: 'Yashil energetika', outcome: 'trimmed' }),
    })
    renderCreate()

    await pickPurpose(uz('purpose.erkin'))
    await writeTopic('Yashil energetika, 15 ta slayd')
    await pickSize(/6–9 slayd/)
    expect(screen.getByText(uz('create.topicTrimmed'))).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: uz('create.submit') }))
    expect(await screen.findByText('deck page')).toBeInTheDocument()
    expect(orderSent().topic).toBe('Yashil energetika')
  })

  it('writes a defence from an uploaded work, asking about the empty title page first', async () => {
    serve({
      'POST /sources': () =>
        json(201, { source_id: 'src-1', title: 'Raqamli marketing samaradorligi' }),
    })
    renderCreate()

    await pickPurpose(uz('purpose.himoya_bmi'))
    expect(
      await screen.findByRole('heading', { name: uz('create.headingWork') }),
    ).toBeInTheDocument()
    expect(first('button', uz('create.nextQuestion'))).toBeDisabled()

    const input = document.querySelector<HTMLInputElement>('input[type=file]')!
    const file = new File(['%PDF'], 'BMI ish.pdf', { type: 'application/pdf' })
    fireEvent.change(input, { target: { files: [file] } })

    expect(await screen.findByText(uz('create.fileRead'))).toBeInTheDocument()
    const upload = sent('POST /api/v1/sources')[0]!
    expect(upload.url).toBe('/api/v1/sources?filename=BMI+ish.pdf')
    expect(upload.headers.get('Content-Type')).toBe('application/octet-stream')
    expect(screen.getByRole('textbox', { name: uz('create.topicFromFile') })).toHaveValue(
      'Raqamli marketing samaradorligi',
    )

    fireEvent.click(first('button', uz('create.next')))
    await pickSize(/6–9 slayd/)
    expect(screen.getByText(uz('create.answerFile'))).toBeInTheDocument()
    expect(screen.getByText('BMI ish.pdf')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: uz('create.submit') }))
    const sheet = await screen.findByRole('dialog', { name: uz('create.titleEmpty') })
    // Fayl sarlavhasi mavzu tekshiruvidan oʻtmaydi.
    expect(sent('POST /api/v1/topics/check')).toHaveLength(0)

    fireEvent.click(within(sheet).getByRole('button', { name: uz('create.titleSkip') }))
    expect(await screen.findByText('deck page')).toBeInTheDocument()
    expect(orderSent()).toMatchObject({
      purpose: 'himoya_bmi',
      source_id: 'src-1',
      topic: 'Raqamli marketing samaradorligi',
    })
  })

  it('turns away a file that is not .docx or .pdf without uploading it', async () => {
    serve()
    renderCreate()

    await pickPurpose(uz('purpose.himoya_bmi'))
    await screen.findByRole('heading', { name: uz('create.headingWork') })
    const input = document.querySelector<HTMLInputElement>('input[type=file]')!
    fireEvent.change(input, { target: { files: [new File(['x'], 'slaydlar.pptx')] } })

    expect(await screen.findByRole('alert')).toHaveTextContent(uz('create.fileFormat'))
    expect(sent('POST /api/v1/sources')).toHaveLength(0)
    expect(screen.getByText(uz('create.fileTelegram'))).toBeInTheDocument()
  })

  it('sends a writer without a file back to the genres', async () => {
    serve()
    renderCreate()

    await pickPurpose(uz('purpose.himoya_bmi'))
    await screen.findByRole('heading', { name: uz('create.headingWork') })
    fireEvent.click(screen.getByRole('button', { name: uz('create.noFile') }))

    expect(
      await screen.findByRole('heading', { name: uz('create.purposeTitle') }),
    ).toBeInTheDocument()
    expect(screen.getByText(uz('create.noFileLead'))).toBeInTheDocument()
  })

  it('asks to join the channel on not_subscribed and checks again', async () => {
    let refusals = 2
    serve({
      'POST /decks': () =>
        refusals-- > 0
          ? json(403, { detail: 'not_subscribed' })
          : json(201, { id: 'deck-1', status: 'queued' }),
    })
    renderCreate()

    await pickPurpose(uz('purpose.erkin'))
    await writeTopic('Quyosh tizimi')
    await pickSize(/6–9 slayd/)
    fireEvent.click(screen.getByRole('button', { name: uz('create.submit') }))

    const sheet = await screen.findByRole('dialog', { name: uz('create.subscribeTitle') })
    expect(within(sheet).getByRole('link', { name: uz('create.subscribeOpen') })).toHaveAttribute(
      'href',
      'https://t.me/taqdimchi',
    )

    fireEvent.click(within(sheet).getByRole('button', { name: uz('create.subscribeCheck') }))
    expect(await within(sheet).findByText(uz('create.subscribeMissing'))).toBeInTheDocument()

    fireEvent.click(within(sheet).getByRole('button', { name: uz('create.subscribeCheck') }))
    expect(await screen.findByText('deck page')).toBeInTheDocument()
  })

  it('shows the deck a busy slot waits for, with its progress', async () => {
    serve({
      'POST /decks': () => json(409, { detail: 'busy' }),
      'GET /decks/active': () =>
        json(200, {
          id: 'deck-9',
          status: 'running',
          topic: 'Sunʼiy intellekt taʼlimda',
          progress: { step: 'step_writing', slide: 7, slides: 12 },
        }),
    })
    renderCreate()

    await pickPurpose(uz('purpose.erkin'))
    await writeTopic('Quyosh tizimi')
    await pickSize(/6–9 slayd/)
    fireEvent.click(screen.getByRole('button', { name: uz('create.submit') }))

    const sheet = await screen.findByRole('dialog', { name: uz('create.busyTitle') })
    expect(await within(sheet).findByText('Sunʼiy intellekt taʼlimda')).toBeInTheDocument()
    expect(within(sheet).getByText('7/12')).toBeInTheDocument()
    expect(within(sheet).getByRole('link', { name: uz('create.busyWatch') })).toHaveAttribute(
      'href',
      '/taqdimot/deck-9',
    )
    fireEvent.click(within(sheet).getByRole('button', { name: uz('create.busyOk') }))
  })

  it('keeps the busy sheet plain when no deck holds the slot', async () => {
    serve({
      'POST /decks': () => json(409, { detail: 'busy' }),
      'GET /decks/active': () => json(200, null),
    })
    renderCreate()

    await pickPurpose(uz('purpose.erkin'))
    await writeTopic('Quyosh tizimi')
    await pickSize(/6–9 slayd/)
    fireEvent.click(screen.getByRole('button', { name: uz('create.submit') }))

    const sheet = await screen.findByRole('dialog', { name: uz('create.busyTitle') })
    await waitFor(() => expect(sent('GET /api/v1/decks/active')).toHaveLength(1))
    expect(within(sheet).queryByRole('link', { name: uz('create.busyWatch') })).toBeNull()
    expect(within(sheet).getByRole('button', { name: uz('create.busyOk') })).toBeInTheDocument()
  })

  it('points to the balance on no_funds', async () => {
    serve({ 'POST /decks': () => json(402, { detail: 'no_funds' }) })
    renderCreate()

    await pickPurpose(uz('purpose.erkin'))
    await writeTopic('Quyosh tizimi')
    await pickSize(/6–9 slayd/)
    fireEvent.click(screen.getByRole('button', { name: uz('create.submit') }))

    expect(await screen.findByRole('alert')).toHaveTextContent(uz('refusal.no_funds'))
    expect(screen.getByRole('link', { name: uz('create.topUp') })).toHaveAttribute(
      'href',
      '/balans',
    )
  })

  it('asks for the grade only for a school lesson', async () => {
    serve()
    renderCreate()

    // Talabaga oʻqituvchi janrlari yashirin, havola ularni ochadi.
    await screen.findByRole('radio', { name: new RegExp(uz('purpose.erkin')) })
    expect(screen.queryByRole('radio', { name: /Maktab darsi/ })).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: uz('create.otherRoleTeacher') }))
    await pickPurpose('Maktab darsi')
    await writeTopic('Kasrlar')

    expect(
      await screen.findByRole('heading', { name: uz('create.gradeTitle') }),
    ).toBeInTheDocument()
    expect(screen.getAllByText(uz('create.question', { n: 3, total: 4 }))[0]).toBeInTheDocument()
    fireEvent.click(screen.getByRole('radio', { name: uz('create.grade', { grade: 6 }) }))
    await pickSize(/6–9 slayd/)

    fireEvent.click(screen.getByRole('button', { name: uz('create.submit') }))
    expect(await screen.findByText('deck page')).toBeInTheDocument()
    expect(orderSent()).toMatchObject({ purpose: 'dars_maktab', grade: 6 })
  })

  it('goes back to an answer from the summary and returns to the summary', async () => {
    serve()
    renderCreate()

    await pickPurpose(uz('purpose.erkin'))
    await writeTopic('Quyosh tizimi')
    await pickSize(/6–9 slayd/)

    fireEvent.click(
      screen.getByRole('button', { name: `${uz('deck.change')}: ${uz('create.answerSize')}` }),
    )
    await pickSize(/10–14 slayd/)
    expect(total()).toHaveTextContent(/14\s000 soʻm/)

    fireEvent.click(first('button', uz('create.prevQuestion')))
    expect(await screen.findByRole('heading', { name: uz('create.sizeTitle') })).toBeInTheDocument()
  })

  it('keeps the answers of an unfinished order', async () => {
    serve()
    renderCreate()
    await pickPurpose(uz('purpose.erkin'))
    await writeTopic('Quyosh tizimi')
    await screen.findByRole('heading', { name: uz('create.sizeTitle') })
    expect(JSON.parse(localStorage.getItem('taqdimchi.createDraft.7')!)).toMatchObject({
      purpose: 'erkin',
      topic: 'Quyosh tizimi',
    })
  })

  it('resumes a saved draft at the first unanswered question', async () => {
    localStorage.setItem(
      'taqdimchi.createDraft.7',
      JSON.stringify({ purpose: 'erkin', topic: 'Quyosh tizimi', slideCount: null }),
    )
    serve()
    renderCreate()

    expect(await screen.findByText(uz('create.draftTitle'))).toBeInTheDocument()
    expect(
      screen.getByText(uz('create.draftAnswered', { label: 'Quyosh tizimi', n: 2, total: 3 })),
    ).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: uz('create.draftResume') }))
    expect(await screen.findByRole('heading', { name: uz('create.sizeTitle') })).toBeInTheDocument()
  })

  it('starts over when the draft is dismissed', async () => {
    localStorage.setItem(
      'taqdimchi.createDraft.7',
      JSON.stringify({ purpose: 'erkin', topic: 'Quyosh tizimi' }),
    )
    serve()
    renderCreate()

    fireEvent.click(await screen.findByRole('button', { name: uz('create.draftDismiss') }))
    expect(screen.queryByText(uz('create.draftTitle'))).toBeNull()
    expect(localStorage.getItem('taqdimchi.createDraft.7')).toBeNull()
  })
})
