import type { ButtonHTMLAttributes } from 'react'

type Variant = 'primary' | 'secondary' | 'soft' | 'ghost' | 'waiting'

// Rangni `className` bilan ustidan yozib boʻlmaydi: ikki `text-*` sinfidan qaysi biri
// yutishini CSS tartibi hal qiladi (yozilish tartibi emas) — kerak boʻlsa yangi variant.
const VARIANTS: Record<Variant, string> = {
  // Bir ekranda bitta primary (ui.md "Brend").
  primary: 'bg-brand text-on-brand hover:bg-brand-strong disabled:opacity-50',
  secondary:
    'border border-line bg-surface-raised text-ink hover:bg-surface-sunken disabled:opacity-50',
  // Kartadagi asosiy amal (kutubxona kartasida "Yuklab olish"): primary emas, lekin koʻzga tashlanadi.
  soft: 'bg-brand-soft text-brand-strong hover:bg-brand-soft/70 disabled:opacity-50',
  ghost: 'text-brand-strong hover:bg-brand-soft disabled:opacity-50',
  // Jarayon ketayotgan oʻchiq tugma: xiralashmaydi, matni oʻqiladi (N_Reja "Reja yozilmoqda…").
  waiting: 'bg-surface-sunken text-ink-muted',
}

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant
}

export function Button({ variant = 'primary', className = '', type, ...props }: ButtonProps) {
  return (
    <button
      type={type ?? 'button'}
      className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-md px-5 text-body-strong transition-colors disabled:cursor-not-allowed ${VARIANTS[variant]} ${className}`}
      {...props}
    />
  )
}
