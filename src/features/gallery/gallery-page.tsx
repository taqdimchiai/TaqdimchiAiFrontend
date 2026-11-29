import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Logo } from '@/components/logo'
import { TemplateGallery } from '@/components/template-gallery'
import { useSessionStatus } from '@/features/auth/use-session'
import { useT } from '@/i18n'

/**
 * Ochiq dizaynlar galereyasi (`/dizaynlar`) — kirishdan oldin ham, tokensiz `GET /templates`.
 * Kanvasda alohida artboard yoʻq: `Kirish` dagi havola shu yerga olib keladi, galereya —
 * `D_Dizayn` dagi bilan bir xil (koʻrinish chapda, tanlov oʻngda). Tanlov hech narsani
 * saqlamaydi — faqat katta koʻrinishni almashtiradi; buyurtmada dizayn reja ekranida tanlanadi.
 */
export function GalleryPage() {
  const t = useT()
  const signedIn = useSessionStatus() === 'signed-in'
  const [template, setTemplate] = useState<string | null>(null)

  return (
    <div className="min-h-dvh bg-surface text-ink">
      <header className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-4 md:px-8 md:py-6">
        <Link to={signedIn ? '/' : '/kirish'} className="rounded-sm">
          <Logo className="h-7 w-auto md:h-8" />
        </Link>
        <Link
          to={signedIn ? '/' : '/kirish'}
          className="inline-flex min-h-11 items-center justify-center rounded-md bg-brand px-5 text-body-strong text-on-brand transition-colors hover:bg-brand-strong"
        >
          {signedIn ? t('gallery.create') : t('gallery.signIn')}
        </Link>
      </header>

      <main className="mx-auto flex max-w-6xl flex-col gap-6 px-4 pb-12 md:grid md:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] md:gap-x-10 md:gap-y-6 md:px-8">
        <div className="flex flex-col gap-2 md:col-span-2">
          <h1 className="text-h2 md:text-h1">{t('gallery.title')}</h1>
          <p className="max-w-160 text-body text-ink-muted">{t('gallery.lead')}</p>
        </div>
        <TemplateGallery
          value={template}
          onPick={setTemplate}
          previewNote={t('gallery.note')}
          previewClass="md:col-start-1 md:row-start-2"
          pickerClass="md:col-start-2 md:row-start-2"
        />
      </main>
    </div>
  )
}
