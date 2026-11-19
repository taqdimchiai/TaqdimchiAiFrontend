import { Link } from 'react-router-dom'
import { useT } from '@/i18n'

export function NotFoundPage() {
  const t = useT()

  return (
    <section className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center gap-4 px-4 text-center">
      <h1 className="text-h2 text-ink">{t('notFound.title')}</h1>
      <p className="text-body text-ink-muted">{t('notFound.text')}</p>
      <Link
        to="/"
        className="inline-flex min-h-11 items-center rounded-md bg-brand px-5 text-body-strong text-on-brand hover:bg-brand-strong"
      >
        {t('notFound.home')}
      </Link>
    </section>
  )
}
