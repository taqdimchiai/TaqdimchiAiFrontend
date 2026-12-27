import { Moon, Sun, SunMoon, type LucideIcon } from 'lucide-react'
import type { MessageKey } from '@/i18n'
import type { Theme } from '@/lib/theme'

/** Rejim nomi va belgisi — Profil qatorida ham, tanlash oynasida ham. */
export const THEME_VIEW: Record<Theme, { label: MessageKey; icon: LucideIcon }> = {
  system: { label: 'theme.system', icon: SunMoon },
  light: { label: 'theme.light', icon: Sun },
  dark: { label: 'theme.dark', icon: Moon },
}
