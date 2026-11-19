import { useLocation } from 'react-router-dom'
import { useT, type MessageKey } from '@/i18n'

interface TodoPageProps {
  title: MessageKey
  /** Kanvas artboardlari (`docs/screens.md`). */
  artboards: readonly string[]
  /** Kerakli endpointlar (`api-docs.json`, `/api/v1` dan keyin). */
  endpoints: readonly string[]
}

/**
 * Hali qurilmagan ekran oʻrinbosari: qaysi artboard va endpointlar kerakligini koʻrsatadi.
 * Ekran qurilganda route bu komponent oʻrniga haqiqiy sahifani oladi.
 */
export function TodoPage({ title, artboards, endpoints }: TodoPageProps) {
  const t = useT()
  const { pathname } = useLocation()

  return (
    <section className="mx-auto w-full max-w-3xl">
      <h1 className="text-h2 text-ink md:text-h1">{t(title)}</h1>
      <p className="mt-2 text-body text-ink-muted">{t('todo.lead')}</p>

      <dl className="mt-8 grid gap-6 rounded-lg border border-line bg-surface-raised p-6">
        <div>
          <dt className="text-caption text-ink-muted">{t('todo.route')}</dt>
          <dd className="mt-1">
            <code className="text-body text-ink">{pathname}</code>
          </dd>
        </div>
        <div>
          <dt className="text-caption text-ink-muted">{t('todo.artboards')}</dt>
          <dd className="mt-2 flex flex-wrap gap-2">
            {artboards.map((name) => (
              <code
                key={name}
                className="rounded-pill bg-brand-soft px-3 py-1 text-caption text-brand-strong"
              >
                {name}
              </code>
            ))}
          </dd>
        </div>
        <div>
          <dt className="text-caption text-ink-muted">{t('todo.endpoints')}</dt>
          <dd className="mt-2">
            <ul className="flex flex-col gap-1">
              {endpoints.map((endpoint) => (
                <li key={endpoint}>
                  <code className="text-caption text-ink">{endpoint}</code>
                </li>
              ))}
            </ul>
          </dd>
        </div>
      </dl>
    </section>
  )
}
