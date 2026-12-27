import { Check } from 'lucide-react'
import { Sheet } from '@/components/ui/sheet'
import { useT } from '@/i18n'
import { THEMES, type Theme } from '@/lib/theme'
import { THEME_VIEW } from './theme-view'

/** Kunduzgi / tungi rejim: uch namuna. Bosilganda darhol almashadi — oyna ochiq qoladi, natija koʻrinadi. */
export function ThemeSheet({
  open,
  onClose,
  theme,
  onTheme,
}: {
  open: boolean
  onClose: () => void
  theme: Theme
  onTheme: (theme: Theme) => void
}) {
  const t = useT()
  return (
    <Sheet open={open} onClose={onClose} title={t('theme.title')} description={t('theme.lead')}>
      <div
        role="radiogroup"
        aria-label={t('theme.title')}
        className="grid grid-cols-3 gap-2 px-3 pt-1 pb-3 md:gap-3"
      >
        {THEMES.map((value) => {
          const on = value === theme
          const { label, icon: Icon } = THEME_VIEW[value]
          return (
            <button
              key={value}
              type="button"
              role="radio"
              aria-checked={on}
              onClick={() => onTheme(value)}
              className={`flex min-w-0 flex-col gap-2.5 rounded-md border-2 p-1.5 pb-2.5 transition-colors ${
                on ? 'border-brand bg-brand-soft' : 'border-line hover:bg-surface-sunken'
              }`}
            >
              <span
                aria-hidden="true"
                className="relative block h-28 w-full overflow-hidden rounded-sm"
              >
                <Preview night={value === 'dark'} />
                {value === 'system' && (
                  <span className="absolute inset-0 [clip-path:polygon(100%_0,100%_100%,0_100%)]">
                    <Preview night />
                  </span>
                )}
                {on && (
                  <span className="absolute right-1.5 bottom-1.5 flex size-5 items-center justify-center rounded-pill bg-brand text-on-brand">
                    <Check size={14} strokeWidth={3} />
                  </span>
                )}
              </span>
              <span className="flex items-center justify-center gap-1.5 text-caption text-ink">
                <Icon aria-hidden="true" size={16} strokeWidth={1.75} className="shrink-0" />
                {t(label)}
              </span>
            </button>
          )
        })}
      </div>
    </Sheet>
  )
}

/** Sahifaning kichik maketi — ranglari joriy mavzuga bogʻliq emas (`day-*` / `night-*` tokenlari). */
function Preview({ night }: { night: boolean }) {
  const line = `block h-1.5 rounded-pill ${night ? 'bg-night-line' : 'bg-day-line'}`
  return (
    <span className={`flex h-full flex-col gap-2 p-2.5 ${night ? 'bg-night' : 'bg-day'}`}>
      <span className={`${line} w-1/2`} />
      <span
        className={`flex flex-1 flex-col gap-1.5 rounded-sm p-2 ${night ? 'bg-night-raised' : 'bg-day-raised'}`}
      >
        <span className={`${line} w-full`} />
        <span className={`${line} w-2/3`} />
      </span>
      <span className={`block h-3.5 rounded-pill ${night ? 'bg-night-brand' : 'bg-day-brand'}`} />
    </span>
  )
}
