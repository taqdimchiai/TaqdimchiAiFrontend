import { createBrowserRouter } from 'react-router-dom'
import { AppShell } from '@/components/app-shell'
import { NotFoundPage } from '@/components/not-found-page'
import { TodoPage } from '@/components/todo-page'
import { AuthGuard } from '@/features/auth/auth-guard'
import { LoginPage } from '@/features/auth/login-page'
import { CreatePage } from '@/features/create/create-page'
import { DeckPage } from '@/features/deck/deck-page'
import { LibraryDeckPage } from '@/features/library/library-deck-page'
import { LibraryPage } from '@/features/library/library-page'
import { QuestionsPage } from '@/features/library/questions-page'
import { RestylePage } from '@/features/library/restyle-page'
import { ProfilePage } from '@/features/profile/profile-page'

/**
 * Route'lar — `docs/screens.md` jadvali. Har `TodoPage` qurilganda haqiqiy
 * sahifaga almashtiriladi va jadvalga ✅ qoʻyiladi.
 */
export const router = createBrowserRouter([
  {
    // 0. Kirish — ramkasiz, tokensiz.
    // M_Rol — rol endpointi kutilmoqda (Trello #284).
    path: '/kirish',
    element: <LoginPage />,
  },
  {
    element: <AuthGuard />,
    children: [
      {
        element: <AppShell />,
        children: [
          {
            // 1. Yangi taqdimot.
            index: true,
            element: <CreatePage />,
          },
          {
            // 2–4. Reja → dizayn → tayyor: koʻrinishni `WebGeneration.status` hal qiladi.
            path: 'taqdimot/:id',
            // Baho (W_Fikr) — 8-qadam.
            element: <DeckPage />,
          },
          {
            // 5. Kutubxona.
            path: 'taqdimotlar',
            element: <LibraryPage />,
          },
          {
            // 5a. Bitta taqdimot va amallar (N_Taqdimot, N_Amallar).
            path: 'taqdimotlar/:id',
            element: <LibraryDeckPage />,
          },
          {
            // 5a. Boshqa dizayn (N_QaytaChizish / D_Dizayn qayta chizish rejimi).
            path: 'taqdimotlar/:id/dizayn',
            element: <RestylePage />,
          },
          {
            // 5a. Komissiya savollari (W_Savollar).
            path: 'taqdimotlar/:id/savollar',
            element: <QuestionsPage />,
          },
          {
            // 6. Matn tahriri.
            path: 'taqdimotlar/:id/tahrir',
            element: (
              <TodoPage
                title="screen.edit"
                artboards={['Tahrir', 'N_Tahrir', 'W_Rasm']}
                endpoints={[
                  'GET|PUT /library/{deck_id}/text',
                  'POST /library/{deck_id}/pictures',
                  'POST /library/{deck_id}/pictures/upload?path=',
                ]}
              />
            ),
          },
          {
            // 7. Profil.
            path: 'profil',
            // Til (W_Til) va referal (W_Taklif) — 8-qadam; M_Titul oynasi — yaratishda (3-qadam).
            element: <ProfilePage />,
          },
          {
            // 8. Balans.
            path: 'balans',
            element: (
              <TodoPage
                title="screen.balance"
                artboards={['Hisob', 'M_Hisob', 'W_Tarix', 'N_Balans']}
                endpoints={['GET /topups/options', 'POST /topups', 'GET /me/transactions?page=']}
              />
            ),
          },
          {
            // 8a. Toʻlovdan qaytish (`WLCM_WEB_RETURN_URL`).
            path: 'balans/tolov',
            element: (
              <TodoPage
                title="screen.payment"
                artboards={['N_Tolov']}
                endpoints={['GET /topups/{order_id} (poll 3 s)']}
              />
            ),
          },
        ],
      },
    ],
  },
  { path: '*', element: <NotFoundPage /> },
])
