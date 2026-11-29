import { GraduationCap, Presentation, type LucideIcon } from 'lucide-react'
import type { Role } from '@/api/types'
import type { MessageKey } from '@/i18n'

/** Talaba / oʻqituvchi — M_Rol va Profil «Men»; `hint` qisqa (Profil), `long` — M_Rol. */
export const ROLE_CHOICES = [
  {
    key: 'talaba',
    label: 'role.talaba',
    hint: 'role.talabaHint',
    long: 'role.talabaLong',
    icon: GraduationCap,
  },
  {
    key: 'oqituvchi',
    label: 'role.oqituvchi',
    hint: 'role.oqituvchiHint',
    long: 'role.oqituvchiLong',
    icon: Presentation,
  },
] as const satisfies readonly {
  key: Role
  label: MessageKey
  hint: MessageKey
  long: MessageKey
  icon: LucideIcon
}[]
