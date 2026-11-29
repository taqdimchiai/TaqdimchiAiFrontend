import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router-dom'
import { tokenStore } from '@/api/token-store'
import type { WebGeneration, WebMe, WebTopup, WebTopupOptions, WebTransaction } from '@/api/types'
import { I18nProvider, translate } from '@/i18n'
import { leave } from '@/lib/external-url'
import { readPendingTopup, savePendingTopup } from '@/lib/topup'
import { BalancePage } from './balance-page'
import { HistoryPage } from './history-page'
import { PaymentPage } from './payment-page'

const uz = (key: Parameters<typeof translate>[1], args?: Parameters<typeof translate>[2]) =>
  translate('uz', key, args)

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })

const me = {
  language: 'uz',
  role: 'talaba',
  balance: 12000,
  cashback: 3000,
  profile: {},
  profile_fields: [],
  required_channels: [],
} as unknown as WebMe

const options: WebTopupOptions = {
  enabled: true,
  providers: ['payme', 'click', 'uzum'],
  packages: [10000, 25000, 50000, 100000],
  min_amount: 5000,
  max_amount: 1000000,
}

const topup = (status: string): WebTopup => ({
  order_id: 'order-1',
  amount: 25000,
  provider: 'click',
  status,
  checkout_url: 'https://checkout.example/pay/1',
})

const txn = (id: string, kind: string, amount: number, account = 'balance'): WebTransaction => ({
  id,
  account,
  kind,
  amount,
  balance_after: 0,
  generation_id: null,
  created_at: '2026-11-12T10:00:00Z',
})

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
    'GET /me': () => json(200, me),
    'GET /topups/options': () => json(200, options),
    'GET /me/transactions': () =>
      json(200, { items: [txn('t1', 'topup', 25000)], page: 0, pages: 1, total: 1 }),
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

function renderAt(entry: string) {
  const router = createMemoryRouter(
    [
      { path: '/balans', element: <BalancePage /> },
      { path: '/balans/tarix', element: <HistoryPage /> },
      { path: '/balans/tolov', element: <PaymentPage /> },
      { path: '*', element: <p>elsewhere</p> },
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

/** Tugma soʻrov tugaguncha `disabled` — yoqilganini kutib bosamiz. */
async function clickWhenEnabled(name: string) {
  const button = await screen.findByRole('button', { name })
  await waitFor(() => expect(button).toBeEnabled())
  fireEvent.click(button)
  return button
}

const leaveTo = vi.fn<(url: string) => void>()

beforeEach(() => {
  localStorage.clear()
  sessionStorage.clear()
  localStorage.setItem('taqdimchi.language', 'uz')
  tokenStore.set({ access_token: 'a', refresh_token: 'r', expires_in: 900 })
  calls = []
  fetchMock.mockReset()
  leaveTo.mockReset()
  vi.stubGlobal('fetch', fetchMock)
  vi.spyOn(leave, 'to').mockImplementation(leaveTo)
})

describe('BalancePage', () => {
  it('shows the balance and the bonus apart, and the latest entries', async () => {
    serve({})
    renderAt('/balans')
    expect(await screen.findAllByText(/12\s000 soʻm/)).not.toHaveLength(0)
    expect(screen.getAllByText(/3\s000 soʻm/)).not.toHaveLength(0)
    expect(await screen.findByText(uz('txn.topup'))).toBeInTheDocument()
    expect(screen.getByRole('link', { name: uz('balance.all') })).toHaveAttribute(
      'href',
      '/balans/tarix',
    )
  })

  it('orders the picked package through the picked gateway and leaves for checkout', async () => {
    serve({ 'POST /topups': () => json(201, topup('created')) })
    renderAt('/balans')

    fireEvent.click(await screen.findByRole('radio', { name: /25\s000 soʻm/ }))
    fireEvent.click(screen.getByRole('radio', { name: 'Click' }))
    const pay = screen.getByRole('button', { name: uz('topup.payWith', { provider: 'Click' }) })
    fireEvent.click(pay)

    await waitFor(() => expect(leaveTo).toHaveBeenCalledWith('https://checkout.example/pay/1'))
    expect(sent('POST', '/topups')[0]!.body).toEqual({ amount: 25000, provider: 'click' })
    expect(readPendingTopup()).toEqual({ orderId: 'order-1', returnTo: null, deck: null })
    // Sahifa ketayotganda ikkinchi buyurtma ketmasin.
    expect(pay).toBeDisabled()
  })

  it('takes a typed amount only inside the range', async () => {
    serve({ 'POST /topups': () => json(201, topup('created')) })
    renderAt('/balans')

    const own = await screen.findByLabelText(uz('topup.own'))
    const pay = screen.getByRole('button', { name: uz('topup.payWith', { provider: 'Payme' }) })
    fireEvent.change(own, { target: { value: '4 000' } })
    expect(own).toHaveValue('4000')
    expect(pay).toBeDisabled()
    expect(own).toHaveAccessibleDescription(/^Kamida /)

    fireEvent.change(own, { target: { value: '999999999' } })
    expect(pay).toBeDisabled()
    expect(own).toHaveAccessibleDescription(/^Koʻpi bilan /)

    fireEvent.change(own, { target: { value: '70000' } })
    expect(pay).toBeEnabled()
    fireEvent.click(pay)
    await waitFor(() =>
      expect(sent('POST', '/topups')[0]!.body).toEqual({ amount: 70000, provider: 'payme' }),
    )
  })

  it('does not open a checkout page that is not https', async () => {
    serve({
      'POST /topups': () => json(201, { ...topup('created'), checkout_url: 'javascript:alert(1)' }),
    })
    renderAt('/balans')
    fireEvent.click(
      await screen.findByRole('button', { name: uz('topup.payWith', { provider: 'Payme' }) }),
    )
    expect(await screen.findByRole('alert')).toHaveTextContent(uz('error.generic'))
    expect(leaveTo).not.toHaveBeenCalled()
    expect(readPendingTopup()).toBeNull()
  })

  it('says the gateway refused in words', async () => {
    serve({ 'POST /topups': () => json(502, { detail: 'gateway_error' }) })
    renderAt('/balans')
    fireEvent.click(
      await screen.findByRole('button', { name: uz('topup.payWith', { provider: 'Payme' }) }),
    )
    expect(await screen.findByText(uz('refusal.gateway_error'))).toBeInTheDocument()
  })

  it('says when soʻm top-ups are off', async () => {
    serve({ 'GET /topups/options': () => json(200, { ...options, enabled: false }) })
    renderAt('/balans')
    expect(await screen.findByText(uz('topup.off'))).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /orqali toʻlash/ })).not.toBeInTheDocument()
  })
})

describe('PaymentPage', () => {
  it('says so when no payment was started in this browser', async () => {
    serve({})
    renderAt('/balans/tolov')
    expect(await screen.findByText(uz('payment.unknownTitle'))).toBeInTheDocument()
    expect(sent('GET', '/topups/order-1')).toHaveLength(0)
  })

  it('waits for the webhook and then leads back to the deck', async () => {
    savePendingTopup({ orderId: 'order-1', returnTo: '/taqdimot/deck-1', deck: null })
    let status = 'created'
    serve({ 'GET /topups/order-1': () => json(200, topup(status)) })
    renderAt('/balans/tolov')

    expect(await screen.findByText(uz('payment.waitTitle'))).toBeInTheDocument()
    expect(
      await screen.findByText(uz('payment.waitText', { provider: 'Click' })),
    ).toBeInTheDocument()
    expect(screen.getByRole('link', { name: uz('payment.reopen') })).toHaveAttribute(
      'href',
      'https://checkout.example/pay/1',
    )

    status = 'paid'
    expect(
      await screen.findByText(uz('payment.paidTitle'), undefined, { timeout: 5000 }),
    ).toBeInTheDocument()
    const back = screen.getByRole('link', { name: uz('payment.toDeck') })
    expect(back).toHaveAttribute('href', '/taqdimot/deck-1')
    // Kredit webhook'da: balans qayta oʻqiladi.
    await waitFor(() => expect(sent('GET', '/me').length).toBeGreaterThan(1))
  }, 10000)

  it('offers another try when the payment did not go through', async () => {
    savePendingTopup({ orderId: 'order-1', returnTo: null, deck: null })
    serve({ 'GET /topups/order-1': () => json(200, topup('cancelled')) })
    renderAt('/balans/tolov')
    expect(await screen.findByText(uz('payment.failTitle'))).toBeInTheDocument()
    expect(screen.getByRole('link', { name: uz('payment.again') })).toHaveAttribute(
      'href',
      '/balans',
    )
    expect(screen.queryByRole('link', { name: uz('payment.toDeck') })).not.toBeInTheDocument()
  })

  it('ignores a stored way back that leaves the site', () => {
    sessionStorage.setItem(
      'taqdimchi.topup',
      JSON.stringify({ orderId: 'order-1', returnTo: '//evil.example' }),
    )
    expect(readPendingTopup()).toEqual({ orderId: 'order-1', returnTo: null, deck: null })
  })

  it('keeps only known design choices for a stored deck', () => {
    sessionStorage.setItem(
      'taqdimchi.topup',
      JSON.stringify({
        orderId: 'order-1',
        returnTo: '/taqdimot/deck-1',
        deck: { id: 'deck-1', choice: { template: 'davlat', density: 'koʻp', evil: 1 } },
      }),
    )
    expect(readPendingTopup()?.deck).toEqual({ id: 'deck-1', choice: { template: 'davlat' } })
  })

  const outline = {
    id: 'deck-1',
    status: 'outline_ready',
    topic: 'Fotosintez',
    purpose: 'erkin',
    language: 'uz',
    slide_count: 10,
    slide_max: 14,
    template: 'halqa',
    charge: 14000,
    skeleton: null,
    progress: null,
    error_kind: null,
    has_file: false,
    created_at: '2026-11-19T10:00:00Z',
  } as unknown as WebGeneration

  const deckPending = () =>
    savePendingTopup({
      orderId: 'order-1',
      returnTo: '/taqdimot/deck-1',
      deck: { id: 'deck-1', choice: { template: 'davlat' } },
    })

  it('continues the deck with the saved design once paid', async () => {
    deckPending()
    serve({
      'GET /topups/order-1': () => json(200, topup('paid')),
      'GET /decks/deck-1': () => json(200, outline),
      'POST /decks/deck-1/approve': () => json(200, { ...outline, status: 'queued' }),
    })
    const router = renderAt('/balans/tolov')

    expect(
      await screen.findByText(/10–14 slayd · Davlat dizayni · 14\s000 soʻm/),
    ).toBeInTheDocument()
    expect(screen.getByRole('link', { name: uz('payment.changeDesign') })).toHaveAttribute(
      'href',
      '/taqdimot/deck-1',
    )

    const start = await clickWhenEnabled(uz('payment.start'))
    fireEvent.click(start)
    await waitFor(() => expect(router.state.location.pathname).toBe('/taqdimot/deck-1'))
    expect(sent('POST', '/decks/deck-1/approve')).toHaveLength(1)
    expect(sent('POST', '/decks/deck-1/approve')[0]?.body).toEqual({ template: 'davlat' })
  })

  it('says when the balance is still short', async () => {
    deckPending()
    serve({
      'GET /topups/order-1': () => json(200, topup('paid')),
      'GET /decks/deck-1': () => json(200, outline),
      'POST /decks/deck-1/approve': () => json(402, { detail: 'no_funds' }),
    })
    renderAt('/balans/tolov')
    await clickWhenEnabled(uz('payment.start'))
    expect(await screen.findByText(uz('refusal.no_funds'))).toBeInTheDocument()
  })

  it('leads back to the deck when the plan was approved elsewhere', async () => {
    deckPending()
    let deck = outline
    serve({
      'GET /topups/order-1': () => json(200, topup('paid')),
      'GET /decks/deck-1': () => json(200, deck),
      'POST /decks/deck-1/approve': () => {
        deck = { ...outline, status: 'rendering' }
        return json(409, { detail: 'wrong_state' })
      },
    })
    renderAt('/balans/tolov')
    await clickWhenEnabled(uz('payment.start'))
    expect(await screen.findByRole('link', { name: uz('payment.toDeck') })).toHaveAttribute(
      'href',
      '/taqdimot/deck-1',
    )
    expect(screen.queryByRole('button', { name: uz('payment.start') })).not.toBeInTheDocument()
  })

  it('checks the payment again on request', async () => {
    savePendingTopup({ orderId: 'order-1', returnTo: null, deck: null })
    serve({ 'GET /topups/order-1': () => json(200, topup('created')) })
    renderAt('/balans/tolov')
    await clickWhenEnabled(uz('payment.check'))
    await waitFor(() => expect(sent('GET', '/topups/order-1').length).toBeGreaterThan(1))
  })
})

describe('HistoryPage', () => {
  it('filters income and spending and loads the next page', async () => {
    serve({
      'GET /me/transactions': (call) =>
        call.search.get('page') === '1'
          ? json(200, { items: [txn('t3', 'refund', 9000)], page: 1, pages: 2, total: 3 })
          : json(200, {
              items: [txn('t1', 'spend', -14000), txn('t2', 'bonus_signup', 3000, 'cashback')],
              page: 0,
              pages: 2,
              total: 3,
            }),
    })
    renderAt('/balans/tarix')

    const list = await screen.findByRole('list')
    expect(within(list).getByText(uz('txn.spend'))).toBeInTheDocument()
    expect(within(list).getByText(uz('txn.bonusSignup'))).toBeInTheDocument()
    expect(within(list).getByText(uz('txn.accountCashback'))).toBeInTheDocument()

    fireEvent.click(screen.getByRole('radio', { name: uz('history.in') }))
    expect(screen.queryByText(uz('txn.spend'))).not.toBeInTheDocument()
    expect(screen.getByText(uz('txn.bonusSignup'))).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: uz('history.more') }))
    expect(await screen.findByText(uz('txn.refund'))).toBeInTheDocument()
    expect(sent('GET', '/me/transactions').map((call) => call.search.get('page'))).toEqual([
      '0',
      '1',
    ])
    expect(screen.queryByRole('button', { name: uz('history.more') })).not.toBeInTheDocument()
  })

  it('names the deck and the gateway on the second line', async () => {
    serve({
      'GET /me/transactions': () =>
        json(200, {
          items: [
            { ...txn('t1', 'spend', -14000), topic: 'Yashil energetika', slide_count: 12 },
            { ...txn('t2', 'topup', 25000), provider: 'payme' },
            { ...txn('t3', 'topup', 5000), provider: 'boshqa' },
          ],
          page: 0,
          pages: 1,
          total: 3,
        }),
    })
    renderAt('/balans/tarix')

    const list = await screen.findByRole('list')
    expect(within(list).getByText(uz('txn.spendSlides', { n: 12 }))).toBeInTheDocument()
    expect(within(list).getByText(/^Yashil energetika · /)).toBeInTheDocument()
    expect(within(list).getByText(uz('txn.topupPayme'))).toBeInTheDocument()
    // Notanish toʻlov tizimi — oddiy "Toʻldirish".
    expect(within(list).getByText(uz('txn.topup'))).toBeInTheDocument()
  })

  it('shows a table with the balance after each change and pages on a computer', async () => {
    vi.stubGlobal(
      'matchMedia',
      vi.fn((query: string) => ({
        matches: true,
        media: query,
        addEventListener: () => {},
        removeEventListener: () => {},
      })),
    )
    serve({
      'GET /me/transactions': (call) =>
        call.search.get('page') === '1'
          ? json(200, {
              items: [{ ...txn('t3', 'refund', 9000), balance_after: 23000 }],
              page: 1,
              pages: 2,
              total: 3,
            })
          : json(200, {
              items: [{ ...txn('t1', 'spend', -14000), balance_after: 9000 }],
              page: 0,
              pages: 2,
              total: 3,
            }),
    })
    renderAt('/balans/tarix')

    const table = await screen.findByRole('table')
    const row = within(table).getByText(uz('txn.spend')).closest('tr')!
    expect(within(row).getByText(uz('txn.accountBalance'))).toBeInTheDocument()
    expect(row).toHaveTextContent(/9\s000/)
    expect(screen.getByText(uz('history.pageOf', { page: 1, pages: 2 }))).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: uz('history.more') })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: uz('history.prev') })).toBeDisabled()

    fireEvent.click(screen.getByRole('button', { name: uz('history.next') }))
    expect(await screen.findByText(uz('txn.refund'))).toBeInTheDocument()
    expect(screen.queryByText(uz('txn.spend'))).not.toBeInTheDocument()
    expect(screen.getByText(uz('history.pageOf', { page: 2, pages: 2 }))).toBeInTheDocument()
    expect(screen.getByRole('button', { name: uz('history.next') })).toBeDisabled()
    vi.unstubAllGlobals()
  })
})
