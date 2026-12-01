import { filenameFrom, refreshSession, request } from './client'
import { ApiError, NetworkError } from './errors'
import { tokenStore } from './token-store'

const json = (status: number, body: unknown) =>
  new Response(body === null ? null : JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })

const tokens = (n: number) => ({
  access_token: `access-${n}`,
  refresh_token: `refresh-${n}`,
  expires_in: 900,
})

const fetchMock = vi.fn<typeof fetch>()

beforeEach(() => {
  fetchMock.mockReset()
  vi.stubGlobal('fetch', fetchMock)
  localStorage.clear()
  tokenStore.clear()
})

afterEach(() => {
  vi.unstubAllGlobals()
})

const authHeader = (call: number) =>
  (fetchMock.mock.calls[call]?.[1]?.headers as Record<string, string> | undefined)?.Authorization

describe('request', () => {
  it('sends the Bearer token and parses JSON', async () => {
    tokenStore.set(tokens(1))
    fetchMock.mockResolvedValueOnce(json(200, { id: 7 }))

    await expect(request('/me')).resolves.toEqual({ id: 7 })
    expect(fetchMock.mock.calls[0]?.[0]).toBe('/api/v1/me')
    expect(authHeader(0)).toBe('Bearer access-1')
  })

  it('leaves the token off an open route', async () => {
    tokenStore.set(tokens(1))
    fetchMock.mockResolvedValueOnce(json(200, { purposes: [] }))

    await request('/purposes', { auth: false })
    expect(authHeader(0)).toBeUndefined()
  })

  it('drops empty query params', async () => {
    tokenStore.set(tokens(1))
    fetchMock.mockResolvedValueOnce(json(200, {}))

    await request('/templates', { params: { purpose: 'erkin', grade: null, x: undefined } })
    expect(fetchMock.mock.calls[0]?.[0]).toBe('/api/v1/templates?purpose=erkin')
  })

  it('sends a Blob as raw bytes', async () => {
    tokenStore.set(tokens(1))
    fetchMock.mockResolvedValueOnce(json(201, {}))

    const file = new Blob(['%PDF'])
    await request('/sources', { method: 'POST', params: { filename: 'ish 1.pdf' }, body: file })
    const [url, init] = fetchMock.mock.calls[0] ?? []
    expect(url).toBe('/api/v1/sources?filename=ish+1.pdf')
    expect(init?.body).toBe(file)
    expect((init?.headers as Record<string, string>)['Content-Type']).toBe(
      'application/octet-stream',
    )
  })

  it('on 401 refreshes once and retries', async () => {
    tokenStore.set(tokens(1))
    fetchMock
      .mockResolvedValueOnce(json(401, { detail: 'not signed in' }))
      .mockResolvedValueOnce(json(200, tokens(2)))
      .mockResolvedValueOnce(json(200, { ok: true }))

    await expect(request('/me')).resolves.toEqual({ ok: true })
    expect(fetchMock.mock.calls[1]?.[0]).toBe('/api/v1/auth/refresh')
    expect(fetchMock.mock.calls[1]?.[1]?.body).toBe(JSON.stringify({ refresh_token: 'refresh-1' }))
    expect(authHeader(2)).toBe('Bearer access-2')
    expect(tokenStore.getRefresh()).toBe('refresh-2')
  })

  it('shares one refresh between parallel 401s', async () => {
    tokenStore.set(tokens(1))
    fetchMock.mockImplementation(async (input, init) => {
      if (String(input).endsWith('/auth/refresh')) return json(200, tokens(2))
      const auth = (init?.headers as Record<string, string>).Authorization
      return auth === 'Bearer access-2' ? json(200, {}) : json(401, {})
    })

    await Promise.all([request('/me'), request('/library'), request('/me/referral')])
    const refreshes = fetchMock.mock.calls.filter(([url]) => String(url).endsWith('/auth/refresh'))
    expect(refreshes).toHaveLength(1)
  })

  it('marks a working session expired when the refresh is refused', async () => {
    tokenStore.set(tokens(1))
    fetchMock
      .mockResolvedValueOnce(json(401, {}))
      .mockResolvedValueOnce(json(401, { detail: 'not signed in' }))

    await expect(request('/me')).rejects.toBeInstanceOf(ApiError)
    expect(tokenStore.getStatus()).toBe('expired')
    expect(tokenStore.getRefresh()).toBeNull()

    // Keyingi 401 lar oynani yopmaydi: qayta kirishgacha `expired`.
    fetchMock.mockResolvedValueOnce(json(401, {}))
    await expect(request('/me')).rejects.toBeInstanceOf(ApiError)
    expect(tokenStore.getStatus()).toBe('expired')
  })

  it('signs out when the refresh is refused while restoring', async () => {
    localStorage.setItem('taqdimchi.refresh', 'refresh-1')
    fetchMock.mockResolvedValueOnce(json(401, { detail: 'not signed in' }))

    expect(await refreshSession()).toBe(false)
    expect(tokenStore.getStatus()).toBe('signed-out')
  })

  it('refreshes ahead when the access token is about to expire', async () => {
    tokenStore.set({ ...tokens(1), expires_in: 30 })
    fetchMock.mockResolvedValueOnce(json(200, tokens(2))).mockResolvedValueOnce(json(200, {}))

    await request('/me')
    expect(fetchMock.mock.calls[0]?.[0]).toBe('/api/v1/auth/refresh')
    expect(authHeader(1)).toBe('Bearer access-2')
  })

  it('wraps a failed fetch in NetworkError', async () => {
    tokenStore.set(tokens(1))
    fetchMock.mockRejectedValueOnce(new TypeError('Failed to fetch'))

    await expect(request('/me')).rejects.toBeInstanceOf(NetworkError)
  })

  it.each([502, 503, 429])('keeps the session when the refresh answers %i', async (status) => {
    localStorage.setItem('taqdimchi.refresh', 'refresh-1')
    fetchMock.mockResolvedValueOnce(json(status, {}))

    await expect(refreshSession()).resolves.toBe(false)
    expect(tokenStore.getRefresh()).toBe('refresh-1')
  })

  it('keeps a working session when the refresh after a 401 hits a 502', async () => {
    tokenStore.set(tokens(1))
    fetchMock.mockResolvedValueOnce(json(401, {})).mockResolvedValueOnce(json(502, {}))

    await expect(request('/me')).rejects.toBeInstanceOf(ApiError)
    expect(tokenStore.getRefresh()).toBe('refresh-1')
    expect(tokenStore.getStatus()).toBe('signed-in')
  })

  it('keeps the refresh token when the network is down', async () => {
    localStorage.setItem('taqdimchi.refresh', 'refresh-1')
    fetchMock.mockRejectedValueOnce(new TypeError('Failed to fetch'))

    await expect(refreshSession()).resolves.toBe(false)
    expect(tokenStore.getRefresh()).toBe('refresh-1')
  })
})

describe('filenameFrom', () => {
  it('prefers the UTF-8 name', () => {
    expect(
      filenameFrom(`attachment; filename="deck.pptx"; filename*=UTF-8''Ta%CA%BClim.pptx`),
    ).toBe('Taʼlim.pptx')
  })

  it('falls back to the ASCII name', () => {
    expect(filenameFrom('attachment; filename="deck.pptx"')).toBe('deck.pptx')
    expect(filenameFrom(null)).toBeNull()
  })
})
