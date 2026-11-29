import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router-dom'
import { tokenStore } from '@/api/token-store'
import type { WebMe } from '@/api/types'
import { I18nProvider, translate } from '@/i18n'
import { RoleGate } from './role-gate'

const uz = (key: Parameters<typeof translate>[1], args?: Parameters<typeof translate>[2]) =>
  translate('uz', key, args)

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })

const newcomer: WebMe = {
  id: 7,
  first_name: 'Jasur',
  username: null,
  language: 'uz',
  role: null,
  balance: 0,
  cashback: 0,
  profile: {},
  profile_fields: ['full_name'],
}

const fetchMock = vi.fn<typeof fetch>()

function renderGate() {
  const router = createMemoryRouter(
    [{ element: <RoleGate />, children: [{ path: '/', element: <p>create page</p> }] }],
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

beforeEach(() => {
  localStorage.setItem('taqdimchi.language', 'uz')
  tokenStore.set({ access_token: 'a', refresh_token: 'r', expires_in: 900 })
  fetchMock.mockReset()
  vi.stubGlobal('fetch', fetchMock)
})

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('RoleGate (M_Rol)', () => {
  it('asks a newcomer who they are, saves the role and lets them in', async () => {
    const bodies: unknown[] = []
    fetchMock.mockImplementation(async (input, init) => {
      if (String(input).endsWith('/me/role')) {
        bodies.push(JSON.parse(String(init?.body)))
        return json(200, { ...newcomer, role: 'talaba' })
      }
      return json(200, newcomer)
    })
    renderGate()

    expect(await screen.findByRole('heading', { name: uz('role.title') })).toBeInTheDocument()
    expect(screen.getByText(uz('role.welcome', { name: 'Jasur' }))).toBeInTheDocument()
    const go = screen.getByRole('button', { name: uz('role.continue') })
    expect(go).toBeDisabled()

    fireEvent.click(screen.getByRole('radio', { name: new RegExp(uz('role.talaba')) }))
    fireEvent.click(go)

    expect(await screen.findByText('create page')).toBeInTheDocument()
    expect(bodies).toEqual([{ role: 'talaba' }])
  })

  it('words a failed save and stays on the question', async () => {
    fetchMock.mockImplementation(async (input) =>
      String(input).endsWith('/me/role')
        ? json(503, { detail: 'queue_down' })
        : json(200, newcomer),
    )
    renderGate()

    fireEvent.click(await screen.findByRole('radio', { name: new RegExp(uz('role.oqituvchi')) }))
    fireEvent.click(screen.getByRole('button', { name: uz('role.continue') }))

    expect(await screen.findByRole('alert')).toHaveTextContent(uz('refusal.queue_down'))
    expect(screen.queryByText('create page')).toBeNull()
  })

  it('does not stop someone whose role is known', async () => {
    fetchMock.mockImplementation(async () => json(200, { ...newcomer, role: 'oqituvchi' }))
    renderGate()
    await waitFor(() => expect(screen.getByText('create page')).toBeInTheDocument())
  })
})
