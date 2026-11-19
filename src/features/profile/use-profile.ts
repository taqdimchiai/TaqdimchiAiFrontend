import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { meApi } from '@/api/endpoints'
import { queryKeys } from '@/api/query-keys'
import type { DeckMeta, WebMe } from '@/api/types'

/** Titul varagʻining foydalanuvchi yozadigan maydonlari (`year`, `grade`, `day` — backendniki). */
export const PROFILE_FIELDS = [
  'full_name',
  'university',
  'faculty',
  'department',
  'group',
  'supervisor',
  'school',
  'subject',
  'city',
] as const
export type ProfileField = (typeof PROFILE_FIELDS)[number]

/** Backend `Line` chegarasi. */
export const PROFILE_FIELD_MAX = 120

const isProfileField = (name: string): name is ProfileField =>
  (PROFILE_FIELDS as readonly string[]).includes(name)

/** `WebMe.profile_fields` — rolga qarab, tartibi bilan; bizga notanish nom tashlanadi. */
export function formFields(me: WebMe): ProfileField[] {
  return me.profile_fields.filter(isProfileField)
}

export function useMe() {
  return useQuery({ queryKey: queryKeys.me.detail(), queryFn: meApi.get })
}

/**
 * `PUT /me/profile` — formadagi maydonlar butunligicha: boʻshatilgan maydon tozalanadi,
 * boshqa rolning maydoni backendda tegilmaydi. Saqlashlar navbat bilan ketadi
 * (`scope`), aks holda eski soʻrov yangisidan keyin yetib kelib uni bosib ketishi mumkin.
 */
export function useSaveProfile() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (profile: DeckMeta) => meApi.updateProfile(profile),
    scope: { id: 'me-profile' },
    onSuccess: (me) => queryClient.setQueryData(queryKeys.me.detail(), me),
  })
}
