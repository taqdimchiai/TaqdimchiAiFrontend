import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect } from 'react'
import { meApi } from '@/api/endpoints'
import { queryKeys } from '@/api/query-keys'
import type { DeckMeta, Role, WebMe } from '@/api/types'
import { isLanguage, useLanguage, type Language, type TFunction } from '@/i18n'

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

export const isProfileField = (name: string): name is ProfileField =>
  (PROFILE_FIELDS as readonly string[]).includes(name)

/** `WebMe.profile_fields` — rolga qarab, tartibi bilan; bizga notanish nom tashlanadi. */
export function formFields(me: WebMe): ProfileField[] {
  return me.profile_fields.filter(isProfileField)
}

/** Forma qiymatlari: har maydon satr (boʻsh — `''`). */
export type TitleValues = Record<ProfileField, string>

export function valuesOf(profile: DeckMeta): TitleValues {
  const values = {} as TitleValues
  for (const field of PROFILE_FIELDS) values[field] = profile[field] ?? ''
  return values
}

/** Formadagi maydonlar butunligicha: boʻsh maydon `null` — backend uni tozalaydi. */
export function metaOf(fields: readonly ProfileField[], values: TitleValues): DeckMeta {
  const meta: DeckMeta = {}
  for (const field of fields) meta[field] = values[field].trim() || null
  return meta
}

/** Titulga qoʻyiladigan hech narsa yoʻq (N_TitulBosh). */
export function isTitleEmpty(me: WebMe): boolean {
  return formFields(me).every((field) => !me.profile[field]?.trim())
}

/** Koʻrsatiladigan ism: Telegram ismi, boʻlmasa `@username`, boʻlmasa mahsulot nomi. */
export function displayName(me: WebMe, t: TFunction): string {
  return me.first_name || (me.username ? `@${me.username}` : t('app.name'))
}

/** Avatar harfi. */
export function initialOf(name: string): string {
  return name.replace('@', '').charAt(0).toUpperCase()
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

/**
 * `PUT /me/role` (M_Rol, Profil «Men») — javob toʻliq `WebMe`: yangi rolning
 * `profile_fields` bilan. Janrlar `role` boʻyicha sahifada saralanadi — `me` yetadi.
 */
export function useSaveRole() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (role: Role) => meApi.updateRole(role),
    scope: { id: 'me-role' },
    onSuccess: (me) => queryClient.setQueryData(queryKeys.me.detail(), me),
  })
}

/**
 * `PUT /me/language` — javob toʻliq `WebMe`; interfeys tili ham shu zahoti almashadi.
 * Bot ham shu tilda javob beradi (backend).
 */
export function useSaveLanguage() {
  const queryClient = useQueryClient()
  const { setLanguage } = useLanguage()
  return useMutation({
    mutationFn: (language: Language) => meApi.updateLanguage(language),
    onSuccess: (me) => {
      queryClient.setQueryData(queryKeys.me.detail(), me)
      if (isLanguage(me.language)) setLanguage(me.language)
    },
  })
}

/**
 * Kirgandan keyin interfeys tili — `WebMe.language` (bot bilan bitta). Kirishdan oldingi
 * tanlov (brauzer / `localStorage`) server javobi kelguncha turadi.
 */
export function useServerLanguage() {
  const me = useMe()
  const { language, setLanguage } = useLanguage()
  const server = me.data?.language
  useEffect(() => {
    if (isLanguage(server) && server !== language) setLanguage(server)
  }, [server, language, setLanguage])
}

/** `GET /me/referral` — taklif havolasi (botga), bitta doʻst uchun bonus, kelganlar soni. */
export function useReferral() {
  return useQuery({ queryKey: queryKeys.me.referral(), queryFn: meApi.referral })
}
