import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, fireEvent, render, screen } from '@testing-library/react'
import { createMemoryRouter, RouterProvider, useLocation } from 'react-router-dom'
import { tokenStore } from '@/api/token-store'
import { I18nProvider, translate } from '@/i18n'
import { AuthGuard } from './auth-guard'

const uz = (key: Parameters<typeof translate>[1]) => translate('uz', key)

function Where() {
  const location = useLocation()
  return <p>{`${location.pathname}${location.search}`}</p>
}

function renderAt(path: string) {
  const router = createMemoryRouter(
    [
      { path: '/kirish', element: <Where /> },
      { element: <AuthGuard />, children: [{ path: '/taqdimot/:id', element: <p>deck</p> }] },
    ],
    { initialEntries: [path] },
  )
  render(
    <I18nProvider>
      <QueryClientProvider client={new QueryClient()}>
        <RouterProvider router={router} />
      </QueryClientProvider>
    </I18nProvider>,
  )
}

beforeEach(() => {
  localStorage.clear()
  localStorage.setItem('taqdimchi.language', 'uz')
  tokenStore.clear()
})

describe('AuthGuard', () => {
  it('sends a signed-out visitor to sign in with the way back', async () => {
    renderAt('/taqdimot/7')
    expect(await screen.findByText('/kirish?keyin=%2Ftaqdimot%2F7')).toBeInTheDocument()
  })

  it('keeps the page under a sign-in sheet when the session expires', async () => {
    tokenStore.set({ access_token: 'a', refresh_token: 'r', expires_in: 900, token_type: 'bearer' })
    renderAt('/taqdimot/7')
    expect(await screen.findByText('deck')).toBeInTheDocument()

    act(() => tokenStore.end())
    expect(screen.getByText('deck')).toBeInTheDocument()
    expect(screen.getByText(uz('session.expiredTitle'))).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: uz('login.button') }))
    expect(await screen.findByText('/kirish?keyin=%2Ftaqdimot%2F7')).toBeInTheDocument()
  })
})
