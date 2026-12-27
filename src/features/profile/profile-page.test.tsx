import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { tokenStore } from '@/api/token-store'
import type { WebMe } from '@/api/types'
import { I18nProvider, translate } from '@/i18n'
import { ProfilePage } from './profile-page'

const uz = (key: Parameters<typeof translate>[1]) => translate('uz', key)

const json = (status: number, body: unknown) =>
  new Response(body === null ? null : JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })

const student: WebMe = {
  id: 7,
  first_name: 'Jasur',
  username: 'jasur_k',
  language: 'uz',
  role: 'talaba',
  balance: 12000,
  cashback: 0,
  profile: { full_name: 'Karimov Jasur', group: 'MR-41', school: 'eski maktab' },
  profile_fields: [
    'full_name',
    'university',
    'faculty',
    'department',
    'group',
    'supervisor',
    'city',
  ],
}

const fetchMock = vi.fn<typeof fetch>()

function renderProfile() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(
    <I18nProvider>
      <QueryClientProvider client={client}>
        <MemoryRouter>
          <ProfilePage />
        </MemoryRouter>
      </QueryClientProvider>
    </I18nProvider>,
  )
}

beforeEach(() => {
  localStorage.clear()
  localStorage.setItem('taqdimchi.language', 'uz')
  tokenStore.set({ access_token: 'a', refresh_token: 'r', expires_in: 900 })
  fetchMock.mockReset()
  vi.stubGlobal('fetch', fetchMock)
})

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('ProfilePage', () => {
  it('shows the role’s title fields and saves only those on blur', async () => {
    const bodies: unknown[] = []
    fetchMock.mockImplementation(async (_input, init) => {
      if (init?.method === 'PUT') {
        const body = JSON.parse(String(init.body)) as WebMe['profile']
        bodies.push(body)
        return json(200, { ...student, profile: body })
      }
      return json(200, student)
    })

    renderProfile()

    const name = await screen.findByLabelText(uz('profile.field.full_name'))
    expect(name).toHaveValue('Karimov Jasur')
    expect(screen.queryByLabelText(uz('profile.field.school'))).toBeNull()
    expect(screen.getByText('12 000 soʻm · toʻldirish')).toBeInTheDocument()

    // Oʻzgarmagan maydondan chiqish soʻrov yubormaydi.
    fireEvent.blur(name)
    fireEvent.change(screen.getByLabelText(uz('profile.field.group')), {
      target: { value: '  ' },
    })
    fireEvent.change(screen.getByLabelText(uz('profile.field.city')), {
      target: { value: ' Toshkent ' },
    })
    fireEvent.blur(screen.getByLabelText(uz('profile.field.city')))

    expect(await screen.findByText(uz('profile.saved'))).toBeInTheDocument()
    expect(bodies).toEqual([
      {
        full_name: 'Karimov Jasur',
        university: null,
        faculty: null,
        department: null,
        group: null,
        supervisor: null,
        city: 'Toshkent',
      },
    ])
  })

  it('words a failed save and retries it', async () => {
    let puts = 0
    fetchMock.mockImplementation(async (_input, init) => {
      if (init?.method === 'PUT') {
        puts += 1
        return puts === 1 ? json(429, { detail: 'Too Many Requests' }) : json(200, student)
      }
      return json(200, student)
    })

    renderProfile()

    const city = await screen.findByLabelText(uz('profile.field.city'))
    fireEvent.change(city, { target: { value: 'Samarqand' } })
    fireEvent.blur(city)

    expect(await screen.findByRole('alert')).toHaveTextContent(uz('error.tooFast'))
    fireEvent.click(screen.getByRole('button', { name: uz('action.retry') }))

    expect(await screen.findByText(uz('profile.saved'))).toBeInTheDocument()
    expect(puts).toBe(2)
  })

  it('signs out even when the server does not answer', async () => {
    fetchMock.mockImplementation(async (input) =>
      String(input).endsWith('/auth/logout')
        ? Promise.reject(new TypeError('offline'))
        : json(200, student),
    )

    renderProfile()

    fireEvent.click(await screen.findByRole('button', { name: uz('profile.logout') }))

    await waitFor(() => expect(tokenStore.getStatus()).toBe('signed-out'))
    expect(tokenStore.getRefresh()).toBeNull()
  })

  it('switches the role through PUT /me/role and shows the new role’s fields', async () => {
    const bodies: unknown[] = []
    fetchMock.mockImplementation(async (input, init) => {
      const url = String(input)
      if (url.endsWith('/me/role')) {
        bodies.push(JSON.parse(String(init?.body)))
        return json(200, {
          ...student,
          role: 'oqituvchi',
          profile_fields: ['full_name', 'school', 'subject', 'city'],
        })
      }
      if (url.endsWith('/me/referral')) return json(200, { link: '', bonus: 0, invited: 0 })
      return json(200, student)
    })
    renderProfile()

    const student_ = await screen.findByRole('radio', { name: new RegExp(uz('role.talaba')) })
    expect(student_).toHaveAttribute('aria-checked', 'true')
    expect(screen.getByLabelText(uz('profile.field.faculty'))).toBeInTheDocument()

    fireEvent.click(screen.getByRole('radio', { name: new RegExp(uz('role.oqituvchi')) }))
    await waitFor(() =>
      expect(screen.getByRole('radio', { name: new RegExp(uz('role.oqituvchi')) })).toHaveAttribute(
        'aria-checked',
        'true',
      ),
    )
    expect(bodies).toEqual([{ role: 'oqituvchi' }])
    expect(await screen.findByLabelText(uz('profile.field.school'))).toHaveValue('eski maktab')
    expect(screen.queryByLabelText(uz('profile.field.faculty'))).toBeNull()
  })

  it('links the support contact only when the bot names one', async () => {
    fetchMock.mockImplementation(async (input) => {
      const url = String(input)
      if (url.endsWith('/support')) return json(200, { url: 'https://t.me/taqdimchi_admin' })
      if (url.endsWith('/me/referral')) return json(200, { link: '', bonus: 0, invited: 0 })
      return json(200, student)
    })
    renderProfile()

    const help = await screen.findByRole('link', { name: /Yordam/ })
    expect(help).toHaveAttribute('href', 'https://t.me/taqdimchi_admin')
    expect(help).toHaveTextContent('@taqdimchi_admin')
    expect(screen.getByRole('link', { name: /Taqdimchi haqida/ })).toHaveAttribute(
      'href',
      'https://taqdimchi.uz/',
    )
  })

  it('hides the support row for a missing or unsafe contact', async () => {
    fetchMock.mockImplementation(async (input) => {
      const url = String(input)
      if (url.endsWith('/support')) return json(200, { url: 'javascript:alert(1)' })
      if (url.endsWith('/me/referral')) return json(200, { link: '', bonus: 0, invited: 0 })
      return json(200, student)
    })
    renderProfile()

    expect(await screen.findByText(uz('profile.logout'))).toBeInTheDocument()
    await waitFor(() =>
      expect(fetchMock.mock.calls.some(([input]) => String(input).endsWith('/support'))).toBe(true),
    )
    expect(screen.queryByRole('link', { name: /Yordam/ })).toBeNull()
  })

  it('switches the interface language through PUT /me/language', async () => {
    const bodies: unknown[] = []
    fetchMock.mockImplementation(async (input, init) => {
      const url = String(input)
      if (url.endsWith('/me/language')) {
        bodies.push(JSON.parse(String(init?.body)))
        return json(200, { ...student, language: 'ru' })
      }
      if (url.endsWith('/me/referral')) return json(200, { link: '', bonus: 3000, invited: 2 })
      return json(200, student)
    })

    renderProfile()

    expect(await screen.findByText('+3 000 soʻm')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: new RegExp(uz('profile.language')) }))
    fireEvent.click(screen.getByRole('radio', { name: /Русский/ }))
    fireEvent.click(screen.getByRole('button', { name: uz('action.save') }))

    expect(await screen.findByText(translate('ru', 'profile.logout'))).toBeInTheDocument()
    expect(bodies).toEqual([{ language: 'ru' }])
    expect(localStorage.getItem('taqdimchi.language')).toBe('ru')
  })

  it('applies a theme as soon as it is picked and shows it in the row', async () => {
    fetchMock.mockImplementation(async (input) =>
      String(input).endsWith('/me/referral')
        ? json(200, { link: '', bonus: 0, invited: 0 })
        : json(200, student),
    )
    renderProfile()

    fireEvent.click(await screen.findByRole('button', { name: new RegExp(uz('profile.theme')) }))
    expect(screen.getByRole('radio', { name: uz('theme.light') })).toBeChecked()
    fireEvent.click(screen.getByRole('radio', { name: uz('theme.dark') }))

    expect(screen.getByRole('radio', { name: uz('theme.dark') })).toBeChecked()
    expect(document.documentElement.dataset.theme).toBe('dark')
    expect(localStorage.getItem('taqdimchi.theme')).toBe('dark')
    fireEvent.click(screen.getByRole('button', { name: uz('action.close') }))
    expect(
      screen.getByRole('button', {
        name: new RegExp(`${uz('profile.theme')}\\s*${uz('theme.dark')}$`),
      }),
    ).toBeInTheDocument()
  })
})
