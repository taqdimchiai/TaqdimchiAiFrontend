import { createBrowserRouter } from 'react-router-dom'
import { AppShell } from '@/components/app-shell'
import { NotFoundPage } from '@/components/not-found-page'
import { AuthGuard } from '@/features/auth/auth-guard'
import { BalancePage } from '@/features/balance/balance-page'
import { HistoryPage } from '@/features/balance/history-page'
import { PaymentPage } from '@/features/balance/payment-page'
import { LoginPage } from '@/features/auth/login-page'
import { RoleGate } from '@/features/auth/role-gate'
import { CreatePage } from '@/features/create/create-page'
import { DeckPage } from '@/features/deck/deck-page'
import { EditPage } from '@/features/edit/edit-page'
import { GalleryPage } from '@/features/gallery/gallery-page'
import { LibraryDeckPage } from '@/features/library/library-deck-page'
import { LibraryPage } from '@/features/library/library-page'
import { QuestionsPage } from '@/features/library/questions-page'
import { RestylePage } from '@/features/library/restyle-page'
import { InvitePage } from '@/features/profile/invite-page'
import { ProfilePage } from '@/features/profile/profile-page'

/**
 * Route'lar — `docs/screens.md` jadvali. Har `TodoPage` qurilganda haqiqiy
 * sahifaga almashtiriladi va jadvalga ✅ qoʻyiladi.
 */
export const router = createBrowserRouter([
  {
    // 0. Kirish — ramkasiz, tokensiz.
    path: '/kirish',
    element: <LoginPage />,
  },
  {
    // Ochiq dizaynlar galereyasi — `Kirish` dagi havola, tokensiz (Trello #326).
    path: '/dizaynlar',
    element: <GalleryPage />,
  },
  {
    element: <AuthGuard />,
    children: [
      {
        // M_Rol — `role` null boʻlsa birinchi kirishda (Trello #292), ramkasiz.
        element: <RoleGate />,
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
                // 6. Matn tahriri va rasm almashtirish (Tahrir, N_Tahrir, W_Rasm).
                path: 'taqdimotlar/:id/tahrir',
                element: <EditPage />,
              },
              {
                // 7. Profil.
                path: 'profil',
                // Til (W_Til) — profildagi oyna; M_Titul oynasi — yaratishda (3-qadam).
                element: <ProfilePage />,
              },
              {
                // 7. Doʻstlarni taklif qilish (W_Taklif, D_W_Taklif).
                path: 'profil/taklif',
                element: <InvitePage />,
              },
              {
                // 8. Balans, toʻldirish, soʻnggi yozuvlar (Hisob, M_Hisob).
                path: 'balans',
                element: <BalancePage />,
              },
              {
                // 8. Hisob tarixi (W_Tarix).
                path: 'balans/tarix',
                element: <HistoryPage />,
              },
              {
                // 8a. Toʻlovdan qaytish (N_Tolov) — `WLCM_WEB_RETURN_URL` shu manzil.
                path: 'balans/tolov',
                element: <PaymentPage />,
              },
            ],
          },
        ],
      },
    ],
  },
  { path: '*', element: <NotFoundPage /> },
])
