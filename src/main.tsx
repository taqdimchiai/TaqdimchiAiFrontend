import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { RouterProvider } from 'react-router-dom'
import { Toaster } from 'sonner'
import { ApiError } from '@/api/errors'
import { I18nProvider } from '@/i18n'
import { reloadOnStaleChunk, watchForUpdates } from '@/lib/app-version'
import { applyStoredTheme } from '@/lib/theme'
import { router } from './routes'
import './styles/globals.css'

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      // 4xx — backendning javobi, qayta soʻrash natijani oʻzgartirmaydi.
      retry: (failures, error) =>
        !(error instanceof ApiError && error.status < 500) && failures < 2,
    },
    // Mutatsiya (pul, buyurtma) hech qachon oʻzicha qayta yuborilmaydi.
    mutations: { retry: false },
  },
})

applyStoredTheme()
// Deploydan keyin ochiq qolgan tab: eski chunk yoʻqolsa yoki yangi versiya chiqsa (Trello #342).
reloadOnStaleChunk()
watchForUpdates(router)

const root = document.getElementById('root')
if (!root) throw new Error('#root is missing')

createRoot(root).render(
  <StrictMode>
    <I18nProvider>
      <QueryClientProvider client={queryClient}>
        <RouterProvider router={router} />
        <Toaster
          position="top-center"
          toastOptions={{
            unstyled: true,
            classNames: {
              toast:
                'flex w-full items-center gap-3 rounded-md bg-surface-raised p-4 text-body text-ink shadow-card',
              error: 'text-danger',
              success: 'text-success',
            },
          }}
        />
      </QueryClientProvider>
    </I18nProvider>
  </StrictMode>,
)
