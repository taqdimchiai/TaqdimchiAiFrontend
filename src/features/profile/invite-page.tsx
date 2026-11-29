import { ChevronLeft, Send } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { errorMessage } from '@/api/errors'
import type { WebReferral } from '@/api/types'
import { PageSkeleton } from '@/components/page-skeleton'
import { Button } from '@/components/ui/button'
import { useT, type MessageKey } from '@/i18n'
import { safeExternalUrl } from '@/lib/external-url'
import { formatSom } from '@/lib/format'
import { useReferral } from '@/lib/me'

const STEPS: readonly MessageKey[] = ['invite.step1', 'invite.step2', 'invite.step3']

/** `/profil/taklif` — W_Taklif (telefon) va D_W_Taklif (kompyuter). */
export function InvitePage() {
  const t = useT()
  const referral = useReferral()

  return (
    <div className="mx-auto flex w-full max-w-220 flex-col gap-4 md:gap-6">
      <header className="flex items-center gap-1 md:flex-col md:items-start md:gap-6">
        <Link
          to="/profil"
          aria-label={t('invite.back')}
          className="-ml-2 inline-flex min-h-11 items-center gap-1.5 rounded-sm text-body-strong text-brand-strong max-md:size-12 max-md:justify-center max-md:text-ink md:ml-0"
        >
          <ChevronLeft aria-hidden="true" size={22} strokeWidth={2} />
          <span className="max-md:sr-only">{t('invite.back')}</span>
        </Link>
        <h1 className="text-h3 md:text-h1">{t('invite.title')}</h1>
      </header>

      {referral.isPending ? (
        <PageSkeleton label={t('invite.title')} />
      ) : referral.isError ? (
        <div role="alert" className="flex flex-col items-center gap-4 py-16 text-center">
          <p className="text-body text-ink">{errorMessage(referral.error, t)}</p>
          <Button onClick={() => void referral.refetch()}>{t('action.retry')}</Button>
        </div>
      ) : (
        <Invite referral={referral.data} />
      )}
    </div>
  )
}

function Invite({ referral }: { referral: WebReferral }) {
  const t = useT()
  const link = safeExternalUrl(referral.link)

  return (
    <>
      {/* `grid-cols-1` — minmax(0, 1fr): uzun havola ustunni kengaytirib yubormasin. */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {referral.bonus > 0 && (
          <div className="relative flex flex-col gap-2 overflow-hidden rounded-lg bg-brand px-5 py-6 text-on-brand md:gap-2.5 md:p-7">
            <Stack className="absolute -top-2 -right-4 h-24 w-auto md:-top-3 md:-right-5 md:h-31" />
            <span className="text-caption opacity-85">{t('invite.perFriend')}</span>
            <span className="text-h2 md:text-h1">
              {t('invite.bonus', { bonus: formatSom(referral.bonus, t) })}
            </span>
            <p className="max-w-85 text-body opacity-90">{t('invite.lead')}</p>
          </div>
        )}

        <div className="flex flex-col gap-4">
          {link ? <LinkCard link={link} /> : <NoLink />}
          <div className="grid grid-cols-2 gap-2 md:gap-4">
            <div className="flex flex-col gap-0.5 rounded-lg border border-line bg-surface-raised p-4 md:p-5">
              <span className="text-caption text-ink-muted">{t('invite.invited')}</span>
              <span className="text-h2">{referral.invited}</span>
            </div>
            {/* `earned` — haqiqatda toʻlangani; `bonus × invited` emas (doʻstning birinchi taqdimotidan keyin). */}
            <div className="flex flex-col gap-0.5 rounded-lg border border-line bg-surface-raised p-4 md:p-5">
              <span className="text-caption text-ink-muted">{t('invite.earned')}</span>
              <span className="text-h2 text-success">{formatSom(referral.earned ?? 0, t)}</span>
            </div>
          </div>
        </div>
      </div>

      <section aria-labelledby="invite-how" className="flex flex-col gap-3">
        <h2 id="invite-how" className="sr-only md:not-sr-only md:text-h2">
          {t('invite.howTitle')}
        </h2>
        <ol className="flex flex-col gap-3.5 rounded-lg border border-line bg-surface-raised p-4 md:grid md:grid-cols-3 md:gap-3 md:border-0 md:bg-transparent md:p-0">
          {STEPS.map((step, index) => (
            <li
              key={step}
              className="flex items-center gap-3 text-body md:flex-col md:items-start md:rounded-lg md:border md:border-line md:bg-surface-raised md:p-5"
            >
              <span
                aria-hidden="true"
                className="flex size-6.5 shrink-0 items-center justify-center rounded-pill bg-surface text-caption font-bold md:size-8"
              >
                {index + 1}
              </span>
              {t(step)}
            </li>
          ))}
        </ol>
      </section>
    </>
  )
}

/** Havola, nusxalash va Telegram ulashish oynasi (`t.me/share`). */
function LinkCard({ link }: { link: string }) {
  const t = useT()
  const [copied, setCopied] = useState<'yes' | 'failed' | null>(null)
  const shown = link.replace(/^https:\/\//, '')
  const share = `https://t.me/share/url?${new URLSearchParams({ url: link, text: t('invite.shareText') }).toString()}`

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link)
      setCopied('yes')
    } catch {
      setCopied('failed')
    }
  }

  return (
    <section
      aria-labelledby="invite-link"
      className="flex flex-col gap-2 rounded-lg border border-line bg-surface-raised p-4 md:p-5"
    >
      <h2 id="invite-link" className="text-caption text-ink-muted">
        {t('invite.linkTitle')}
      </h2>
      <div className="flex items-center gap-2 rounded-md bg-surface py-1.5 pr-1.5 pl-4">
        <span className="min-w-0 flex-1 truncate text-body-strong select-all">{shown}</span>
        <button
          type="button"
          onClick={() => void copy()}
          className="min-h-11 shrink-0 rounded-sm bg-brand-soft px-4 text-body-strong font-bold text-brand-strong"
        >
          {t(copied === 'yes' ? 'invite.copied' : 'invite.copy')}
        </button>
      </div>
      <div aria-live="polite" className="empty:hidden">
        {copied === 'failed' && (
          <p role="alert" className="text-caption text-danger">
            {t('invite.copyFailed')}
          </p>
        )}
      </div>
      <a
        href={share}
        target="_blank"
        rel="noopener noreferrer"
        className="mt-1 flex min-h-13 items-center justify-center gap-2.5 rounded-md bg-brand px-6 text-body-strong font-bold text-on-brand hover:bg-brand-strong"
      >
        <Send aria-hidden="true" size={20} strokeWidth={1.75} />
        {t('invite.share')}
      </a>
    </section>
  )
}

function NoLink() {
  const t = useT()
  return (
    <p className="rounded-lg border border-line bg-surface-raised p-5 text-body text-ink-muted">
      {t('invite.noLink')}
    </p>
  )
}

/** Ustma-ust slaydlar motivi brend fonida (on-brand, 14% / 22% / 32%). */
function Stack({ className }: { className: string }) {
  return (
    <svg viewBox="0 0 72 56" aria-hidden="true" className={`fill-on-brand ${className}`}>
      <rect x="22" y="2" width="46" height="32" rx="8" opacity=".14" />
      <rect x="14" y="10" width="46" height="32" rx="8" opacity=".22" />
      <rect x="6" y="20" width="46" height="32" rx="8" opacity=".32" />
    </svg>
  )
}
