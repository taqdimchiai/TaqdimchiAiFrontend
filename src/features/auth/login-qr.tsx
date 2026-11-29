import { create } from 'qrcode'
import { useMemo } from 'react'

/**
 * `bot_url` ning QR kodi — brauzerda chiziladi, hech qayerda saqlanmaydi: har `POST /auth/login`
 * yangi `login_id` beradi, demak yangi kod. `qrcode` ogʻir emas, lekin faqat kompyuterdagi kirishda
 * kerak — `login-page` uni `lazy` bilan yuklaydi (default eksport shuning uchun).
 *
 * Kod ikkala mavzuda ham **och fonda toʻq**: koʻp kameralar teskari QR ni oʻqimaydi.
 */
export default function LoginQr({ url, label }: { url: string; label: string }) {
  const path = useMemo(() => qrPath(url), [url])

  return (
    <svg
      role="img"
      aria-label={label}
      viewBox={`0 0 ${path.size} ${path.size}`}
      shapeRendering="crispEdges"
      className="size-24 shrink-0 rounded-sm bg-surface-raised p-2 dark:bg-ink"
    >
      <path d={path.d} className="fill-ink dark:fill-surface" />
    </svg>
  )
}

/** Har toʻq katak — `1×1` kvadrat; bitta `<path>` (yuzlab `<rect>` emas). */
function qrPath(text: string): { size: number; d: string } {
  const { modules } = create(text, { errorCorrectionLevel: 'M' })
  const parts: string[] = []
  for (let y = 0; y < modules.size; y++) {
    for (let x = 0; x < modules.size; x++) {
      if (modules.get(y, x)) parts.push(`M${x} ${y}h1v1h-1z`)
    }
  }
  return { size: modules.size, d: parts.join('') }
}
