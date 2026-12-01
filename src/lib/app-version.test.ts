import { fetchServedVersion, reloadOnStaleChunk, watchForUpdates } from './app-version'

function fakeRouter(pathname = '/') {
  const listeners = new Set<(state: { location: { pathname: string } }) => void>()
  const router = {
    state: { location: { pathname } },
    subscribe(listener: (state: { location: { pathname: string } }) => void) {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    go(next: string) {
      router.state = { location: { pathname: next } }
      listeners.forEach((listener) => listener(router.state))
    },
  }
  return router
}

const EVERY = 1000

beforeEach(() => {
  sessionStorage.clear()
  vi.useFakeTimers()
})

afterEach(() => {
  vi.useRealTimers()
})

describe('watchForUpdates', () => {
  it('reloads on the next page change once a new version is served', async () => {
    const router = fakeRouter()
    const reload = vi.fn()
    const stop = watchForUpdates(router, {
      current: 'a',
      fetchVersion: () => Promise.resolve('b'),
      reload,
      everyMs: EVERY,
    })

    router.go('/taqdimotlar')
    expect(reload).not.toHaveBeenCalled()

    await vi.advanceTimersByTimeAsync(EVERY)
    expect(reload).not.toHaveBeenCalled()

    router.go('/balans')
    expect(reload).toHaveBeenCalledTimes(1)
    stop()
  })

  it('stays put while the served version is the same or unknown', async () => {
    const router = fakeRouter()
    const reload = vi.fn()
    const versions = ['a', null]
    const stop = watchForUpdates(router, {
      current: 'a',
      fetchVersion: () => Promise.resolve(versions.shift() ?? null),
      reload,
      everyMs: EVERY,
    })

    await vi.advanceTimersByTimeAsync(EVERY * 2)
    router.go('/profil')
    expect(reload).not.toHaveBeenCalled()
    stop()
  })

  it('reloads only once for the same new version', async () => {
    sessionStorage.setItem('taqdimchi.updatedTo', 'b')
    const router = fakeRouter()
    const reload = vi.fn()
    const stop = watchForUpdates(router, {
      current: 'a',
      fetchVersion: () => Promise.resolve('b'),
      reload,
      everyMs: EVERY,
    })

    await vi.advanceTimersByTimeAsync(EVERY)
    router.go('/profil')
    expect(reload).not.toHaveBeenCalled()
    stop()
  })

  it('does nothing without a build version (dev)', async () => {
    const router = fakeRouter()
    const fetchVersion = vi.fn(() => Promise.resolve('b'))
    const reload = vi.fn()
    watchForUpdates(router, { current: null, fetchVersion, reload, everyMs: EVERY })

    await vi.advanceTimersByTimeAsync(EVERY)
    router.go('/profil')
    expect(fetchVersion).not.toHaveBeenCalled()
    expect(reload).not.toHaveBeenCalled()
  })
})

describe('reloadOnStaleChunk', () => {
  it('reloads once and lets a repeated failure through', () => {
    const reload = vi.fn()
    let now = 100_000
    const stop = reloadOnStaleChunk(reload, () => now)

    const first = new Event('vite:preloadError', { cancelable: true })
    window.dispatchEvent(first)
    expect(reload).toHaveBeenCalledTimes(1)
    expect(first.defaultPrevented).toBe(true)

    now += 1000
    const second = new Event('vite:preloadError', { cancelable: true })
    window.dispatchEvent(second)
    expect(reload).toHaveBeenCalledTimes(1)
    expect(second.defaultPrevented).toBe(false)
    stop()
  })
})

describe('fetchServedVersion', () => {
  const respond = (body: unknown, ok = true) =>
    vi.fn(() => Promise.resolve({ ok, json: () => Promise.resolve(body) } as Response))

  it('reads the version', async () => {
    expect(await fetchServedVersion(respond({ version: 'abc' }))).toBe('abc')
  })

  it('treats anything else as unknown', async () => {
    expect(await fetchServedVersion(respond({}))).toBeNull()
    expect(await fetchServedVersion(respond({ version: 'abc' }, false))).toBeNull()
    expect(await fetchServedVersion(vi.fn(() => Promise.reject(new Error('offline'))))).toBeNull()
  })
})
