import { createBrowserRouter } from 'react-router-dom'
import { AppShell } from '@/components/app-shell'
import { NotFoundPage } from '@/components/not-found-page'
import { TodoPage } from '@/components/todo-page'
import { AuthGuard } from '@/features/auth/auth-guard'

/**
 * Route'lar — `docs/screens.md` jadvali. Har `TodoPage` qurilganda haqiqiy
 * sahifaga almashtiriladi va jadvalga ✅ qoʻyiladi.
 */
export const router = createBrowserRouter([
  {
    // 0. Kirish — ramkasiz, tokensiz.
    path: '/kirish',
    element: (
      <main className="px-4 py-10 md:px-10">
        <TodoPage
          title="screen.login"
          artboards={['Kirish', 'M_Kirish', 'M_Rol']}
          endpoints={['POST /auth/login', 'GET /auth/login/{login_id}', 'GET /me']}
        />
      </main>
    ),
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
            element: (
              <TodoPage
                title="screen.create"
                artboards={[
                  'Main',
                  'N_Yaratish',
                  'N_Himoya',
                  'N_Maqsad',
                  'N_Slayd',
                  'N_Til',
                  'N_Dars',
                  'N_Sinf',
                  'N_FaylXato',
                  'W_Mavzu',
                  'W_Obuna',
                  'N_TitulBosh',
                ]}
                endpoints={[
                  'GET /purposes',
                  'GET /pricing',
                  'POST /sources?filename=',
                  'POST /topics/check',
                  'POST /decks',
                ]}
              />
            ),
          },
          {
            // 2–4. Reja → dizayn → tayyor: koʻrinishni `WebGeneration.status` hal qiladi.
            path: 'taqdimot/:id',
            element: (
              <TodoPage
                title="screen.deck"
                artboards={[
                  'Reja',
                  'N_Reja',
                  'N_GenXato',
                  'D_Dizayn',
                  'N_Dizayn',
                  'N_Qoshimcha',
                  'N_Balans',
                  'Tayyor',
                  'M_Tayyor',
                  'W_Fikr',
                ]}
                endpoints={[
                  'GET /decks/{deck_id} (poll 2 s)',
                  'POST /decks/{deck_id}/approve',
                  'POST /decks/{deck_id}/cancel',
                  'POST /decks/{deck_id}/retry',
                  'GET /templates',
                  'GET /library/{deck_id}/file',
                  'GET|PUT /library/{deck_id}/feedback',
                  'GET /feedback/reasons',
                ]}
              />
            ),
          },
          {
            // 5. Kutubxona.
            path: 'taqdimotlar',
            element: (
              <TodoPage
                title="screen.library"
                artboards={['Kutubxona', 'M_Taqdimotlar']}
                endpoints={['GET /library?page=']}
              />
            ),
          },
          {
            // 5a. Bitta taqdimot va amallar.
            path: 'taqdimotlar/:id',
            element: (
              <TodoPage
                title="screen.libraryDeck"
                artboards={['N_Taqdimot', 'N_Amallar', 'N_QaytaChizish', 'D_Dizayn', 'W_Savollar']}
                endpoints={[
                  'POST /library/{deck_id}/restyle',
                  'POST /library/{deck_id}/pdf',
                  'GET /library/{deck_id}/questions',
                  'DELETE /library/{deck_id}',
                ]}
              />
            ),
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
            element: (
              <TodoPage
                title="screen.profile"
                artboards={['Profil', 'M_Profil', 'M_Titul', 'W_Til', 'W_Taklif']}
                endpoints={[
                  'GET /me',
                  'PUT /me/profile',
                  'PUT /me/language',
                  'GET /me/referral',
                  'POST /auth/logout',
                ]}
              />
            ),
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
