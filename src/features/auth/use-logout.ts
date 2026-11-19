import { useMutation, useQueryClient } from '@tanstack/react-query'
import { authApi } from '@/api/endpoints'
import { tokenStore } from '@/api/token-store'

/**
 * `POST /auth/logout`, soʻng tokenlar va kesh tozalanadi. Server javob bermasa ham
 * chiqamiz: foydalanuvchi "Chiqish"ni bosgan, sessiya bu brauzerda qolmasin.
 * `AuthGuard` `signed-out` ni koʻrib `/kirish` ga oʻtkazadi.
 */
export function useLogout() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async () => {
      const refresh = tokenStore.getRefresh()
      if (refresh) await authApi.logout(refresh).catch(() => undefined)
    },
    onSettled: () => {
      tokenStore.clear()
      queryClient.clear()
    },
  })
}
