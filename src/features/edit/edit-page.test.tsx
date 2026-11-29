import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { createMemoryRouter, RouterProvider, useLocation } from 'react-router-dom'
import { tokenStore } from '@/api/token-store'
import type { DeckTextView } from '@/api/types'
import { I18nProvider, translate } from '@/i18n'
import { buildEdit } from './edit-state'
import { EditPage } from './edit-page'

const uz = (key: Parameters<typeof translate>[1], args?: Parameters<typeof translate>[2]) =>
  translate('uz', key, args)

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })

const view: DeckTextView = {
  topic: { path: 'topic', value: 'Fotosintez jarayoni' },
  slides: [
    { number: 1, texts: [] },
    {
      number: 2,
      texts: [
        { path: 'slides.1.title', value: 'Xlorofill' },
        { path: 'slides.1.blocks.0.items.0', value: 'Yorugʻlikni yutadi' },
        { path: 'slides.1.blocks.0.items.1', value: 'Barg yashil boʻladi' },
      ],
    },
  ],
  pictures: [
    {
      path: 'slides.1.blocks.1',
      slide: 2,
      query: 'green leaf',
      asset_id: 7,
      url: 'https://cdn.example/7.jpg',
      credit: null,
    },
  ],
  profile: { full_name: 'Ali Valiyev', university: null },
  fields: ['full_name', 'university'],
  language: 'uz',
}

interface Call {
  path: string
  search: URLSearchParams
  method: string
  headers: Headers
  body: unknown
}

const fetchMock = vi.fn<typeof fetch>()
let calls: Call[] = []

function serve(routes: Record<string, (call: Call) => Response>) {
  const all: Record<string, (call: Call) => Response> = {
    'GET /library/deck-1/text': () => json(200, view),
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
      headers: new Headers(init?.headers),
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
  return <p>at {useLocation().pathname}</p>
}

function renderEditor() {
  const router = createMemoryRouter(
    [
      { path: '/taqdimotlar/:id/tahrir', element: <EditPage /> },
      { path: '*', element: <Where /> },
    ],
    { initialEntries: ['/taqdimotlar/deck-1/tahrir'] },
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

const saveButton = () => screen.getByRole('button', { name: uz('edit.save') })
const slideButton = (n: number) => {
  const nav = screen.getByRole('navigation', { name: uz('edit.slidesNav') })
  return within(nav).getAllByRole('button')[n - 1]!
}

beforeEach(() => {
  localStorage.clear()
  localStorage.setItem('taqdimchi.language', 'uz')
  tokenStore.set({ access_token: 'a', refresh_token: 'r', expires_in: 900 })
  calls = []
  fetchMock.mockReset()
  vi.stubGlobal('fetch', fetchMock)
})

describe('EditPage', () => {
  it('opens on the cover with the topic and the title page', async () => {
    serve({})
    renderEditor()
    expect(await screen.findByLabelText(uz('edit.topic'))).toHaveValue('Fotosintez jarayoni')
    expect(screen.getByRole('textbox', { name: uz('profile.field.full_name') })).toHaveValue(
      'Ali Valiyev',
    )
    expect(saveButton()).toBeDisabled()
  })

  it('saves only the changed lines with the title page and follows the new deck', async () => {
    serve({ 'PUT /library/deck-1/text': () => json(200, { queued: true, deck_id: 'deck-2' }) })
    renderEditor()
    await screen.findByLabelText(uz('edit.topic'))
    fireEvent.click(slideButton(2))
    fireEvent.change(screen.getByLabelText(uz('edit.lineN', { n: 2 })), {
      target: { value: 'Barg yashil rangda  ' },
    })
    expect(screen.getAllByText(new RegExp(uz('edit.changes', { n: 1 }))).length).toBeGreaterThan(0)
    expect(screen.getByText(uz('edit.changed'))).toBeInTheDocument()
    fireEvent.click(saveButton())
    expect(await screen.findByText('at /taqdimot/deck-2')).toBeInTheDocument()
    expect(sent('PUT', '/library/deck-1/text')[0]?.body).toEqual({
      profile: { full_name: 'Ali Valiyev', university: null },
      texts: { 'slides.1.blocks.0.items.1': 'Barg yashil rangda' },
      pictures: {},
    })
  })

  it('marks the line the backend refused and holds the save until it is fixed', async () => {
    serve({
      'PUT /library/deck-1/text': () =>
        json(422, { detail: { path: 'slides.1.blocks.0.items.0' } }),
    })
    renderEditor()
    await screen.findByLabelText(uz('edit.topic'))
    fireEvent.change(screen.getByLabelText(uz('edit.topic')), {
      target: { value: 'Fotosintez' },
    })
    fireEvent.click(saveButton())
    // Rad etilgan qator 2-slaydda — oʻsha slaydga oʻtadi.
    const line = await screen.findByLabelText(uz('edit.lineN', { n: 1 }))
    expect(line).toHaveAttribute('aria-invalid', 'true')
    expect(screen.getByText(uz('edit.tooLong'))).toBeInTheDocument()
    expect(screen.getByText(uz('edit.fixSlide', { n: 2 }))).toBeInTheDocument()
    expect(saveButton()).toBeDisabled()
    fireEvent.change(line, { target: { value: 'Qisqa' } })
    expect(line).not.toHaveAttribute('aria-invalid')
    expect(saveButton()).toBeEnabled()
  })

  it('keeps the draft across visits and drops it once saved', async () => {
    serve({ 'PUT /library/deck-1/text': () => json(200, { queued: true, deck_id: 'deck-2' }) })
    renderEditor()
    fireEvent.change(await screen.findByLabelText(uz('edit.topic')), {
      target: { value: 'Fotosintez' },
    })
    expect(screen.getAllByText(new RegExp(uz('edit.draftSaved'))).length).toBeGreaterThan(0)
    expect(localStorage.getItem('taqdimchi.editDraft.deck-1')).toContain('Fotosintez')
    cleanup()

    renderEditor()
    expect(await screen.findByLabelText(uz('edit.topic'))).toHaveValue('Fotosintez')
    fireEvent.click(saveButton())
    await screen.findByText('at /taqdimot/deck-2')
    expect(localStorage.getItem('taqdimchi.editDraft.deck-1')).toBeNull()
  })

  it('asks before leaving with changes, and can leave keeping the draft', async () => {
    serve({})
    renderEditor()
    fireEvent.change(await screen.findByLabelText(uz('edit.topic')), {
      target: { value: 'Fotosintez' },
    })
    fireEvent.click(screen.getAllByRole('button', { name: uz('action.close') })[0]!)
    expect(await screen.findByText(uz('edit.leaveTitle'))).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: uz('edit.leaveBack') }))
    await waitFor(() => expect(screen.queryByText(uz('edit.leaveTitle'))).toBeNull())
    expect(screen.getByLabelText(uz('edit.topic'))).toHaveValue('Fotosintez')

    fireEvent.click(screen.getAllByRole('button', { name: uz('action.close') })[0]!)
    fireEvent.click(await screen.findByRole('button', { name: uz('edit.leaveLater') }))
    expect(await screen.findByText('at /taqdimotlar/deck-1')).toBeInTheDocument()
    expect(localStorage.getItem('taqdimchi.editDraft.deck-1')).toContain('Fotosintez')
  })

  it('leaves without asking when nothing changed', async () => {
    serve({})
    renderEditor()
    await screen.findByLabelText(uz('edit.topic'))
    fireEvent.click(screen.getAllByRole('button', { name: uz('action.close') })[0]!)
    expect(await screen.findByText('at /taqdimotlar/deck-1')).toBeInTheDocument()
  })

  it('says so when the save changed nothing', async () => {
    serve({ 'PUT /library/deck-1/text': () => json(200, { queued: false, deck_id: null }) })
    renderEditor()
    fireEvent.change(await screen.findByLabelText(uz('edit.topic')), {
      target: { value: 'Fotosintez' },
    })
    fireEvent.click(saveButton())
    expect(await screen.findByText(uz('edit.same'))).toBeInTheDocument()
  })

  it('finds another picture, then sends the chosen one with the save', async () => {
    let found = false
    serve({
      'POST /library/deck-1/pictures': () =>
        found
          ? json(200, {
              found: true,
              picture: { ...view.pictures![0], asset_id: 9, url: 'https://cdn.example/9.jpg' },
            })
          : json(200, { found: false, picture: null }),
      'PUT /library/deck-1/text': () => json(200, { queued: true, deck_id: 'deck-2' }),
    })
    renderEditor()
    await screen.findByLabelText(uz('edit.topic'))
    fireEvent.click(slideButton(2))
    fireEvent.click(screen.getByRole('button', { name: new RegExp(uz('edit.pictureHint')) }))

    const apply = screen.getByRole('button', { name: uz('edit.pictureApply') })
    expect(apply).toBeDisabled()
    fireEvent.click(screen.getByRole('button', { name: new RegExp(uz('edit.pictureAnother')) }))
    expect(await screen.findByText(uz('edit.pictureMissing'))).toBeInTheDocument()
    expect(sent('POST', '/library/deck-1/pictures')[0]?.body).toEqual({
      path: 'slides.1.blocks.1',
      query: null,
      seen: [7],
    })

    found = true
    fireEvent.change(screen.getByLabelText(uz('edit.pictureQuery')), {
      target: { value: 'leaf macro' },
    })
    fireEvent.click(screen.getByRole('button', { name: new RegExp(uz('edit.pictureAnother')) }))
    await waitFor(() => expect(apply).toBeEnabled())
    expect(sent('POST', '/library/deck-1/pictures')[1]?.body).toMatchObject({ query: 'leaf macro' })
    fireEvent.click(apply)

    expect(screen.getByText(uz('edit.pictureChosen'))).toBeInTheDocument()
    fireEvent.click(saveButton())
    await screen.findByText('at /taqdimot/deck-2')
    expect(sent('PUT', '/library/deck-1/text')[0]?.body).toMatchObject({
      pictures: { 'slides.1.blocks.1': { asset_id: 9, query: 'green leaf' } },
    })
  })

  it('uploads the user’s own picture as raw bytes for its block', async () => {
    serve({
      'POST /library/deck-1/pictures/upload': () =>
        json(200, { found: true, picture: { ...view.pictures![0], asset_id: 11 } }),
    })
    renderEditor()
    await screen.findByLabelText(uz('edit.topic'))
    fireEvent.click(slideButton(2))
    fireEvent.click(screen.getByRole('button', { name: new RegExp(uz('edit.pictureHint')) }))
    const input = document.querySelector<HTMLInputElement>('input[type=file]')!
    const file = new File(['png'], 'rasm.png', { type: 'image/png' })
    fireEvent.change(input, { target: { files: [file] } })
    await waitFor(() =>
      expect(screen.getByRole('button', { name: uz('edit.pictureApply') })).toBeEnabled(),
    )
    const upload = sent('POST', '/library/deck-1/pictures/upload')[0]
    expect(upload?.search.get('path')).toBe('slides.1.blocks.1')
    expect(upload?.headers.get('Content-Type')).toBe('application/octet-stream')
    expect(upload?.body).toBe(file)
  })
  it('takes a dropped file, and closes on cancel or Esc without choosing', async () => {
    serve({
      'POST /library/deck-1/pictures/upload': () =>
        json(200, { found: true, picture: { ...view.pictures![0], asset_id: 12 } }),
    })
    renderEditor()
    await screen.findByLabelText(uz('edit.topic'))
    fireEvent.click(slideButton(2))
    const open = () =>
      fireEvent.click(screen.getByRole('button', { name: new RegExp(uz('edit.pictureHint')) }))

    open()
    const dialog = screen.getByRole('dialog')
    expect(within(dialog).getByText('2-slayd · Xlorofill')).toBeInTheDocument()
    fireEvent.click(within(dialog).getByRole('button', { name: uz('edit.cancel') }))
    expect(screen.queryByRole('button', { name: uz('edit.pictureApply') })).not.toBeInTheDocument()

    open()
    const file = new File(['png'], 'tashlangan.png', { type: 'image/png' })
    fireEvent.drop(screen.getByRole('button', { name: new RegExp(uz('edit.pictureUpload')) }), {
      dataTransfer: { files: [file] },
    })
    await waitFor(() =>
      expect(screen.getByRole('button', { name: uz('edit.pictureApply') })).toBeEnabled(),
    )
    expect(sent('POST', '/library/deck-1/pictures/upload')[0]?.body).toBe(file)

    fireEvent(screen.getByRole('dialog'), new Event('cancel', { cancelable: true }))
    expect(screen.queryByRole('button', { name: uz('edit.pictureApply') })).not.toBeInTheDocument()
    expect(screen.queryByText(uz('edit.pictureChosen'))).not.toBeInTheDocument()
  })
})

describe('buildEdit', () => {
  it('drops untouched and unchanged lines and sends every title field', () => {
    const edit = buildEdit(view, {
      texts: { topic: 'Fotosintez jarayoni ', 'slides.1.title': 'Xlorofill nima' },
      pictures: {},
      title: {
        full_name: 'Ali Valiyev',
        university: ' TDU ',
        faculty: '',
        department: '',
        group: '',
        supervisor: '',
        school: '',
        subject: '',
        city: '',
      },
    })
    expect(edit).toEqual({
      profile: { full_name: 'Ali Valiyev', university: 'TDU' },
      texts: { 'slides.1.title': 'Xlorofill nima' },
      pictures: {},
    })
  })
})
