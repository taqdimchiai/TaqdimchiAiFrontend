import { Send } from 'lucide-react'
import { Link } from 'react-router-dom'
import type { WebGeneration } from '@/api/types'
import { Button } from '@/components/ui/button'
import { Sheet } from '@/components/ui/sheet'
import { useT } from '@/i18n'
import { safeExternalUrl } from '@/lib/external-url'
import { stepText } from '@/lib/labels'
import { useActiveDeck } from './use-create'

/** `@name` → `https://t.me/name`; `-100…` id ga havola yoʻq. */
function channelUrl(channel: string): string | null {
  const name = channel.trim().replace(/^@/, '')
  if (!/^[A-Za-z0-9_]{4,}$/.test(name)) return null
  return safeExternalUrl(`https://t.me/${name}`)
}

/** W_Obuna (`not_subscribed`): kanal(lar)ga havola va "tekshirish" — buyurtmani qayta yuboradi. */
export function SubscribeSheet({
  open,
  onClose,
  channels,
  missing,
  checking,
  onCheck,
}: {
  open: boolean
  onClose: () => void
  channels: readonly string[]
  missing: boolean
  checking: boolean
  onCheck: () => void
}) {
  const t = useT()
  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={t('create.subscribeTitle')}
      description={t('create.subscribeText')}
      footer={
        <div className="flex flex-col gap-2">
          {missing && (
            <p role="alert" className="text-caption text-danger">
              {t('create.subscribeMissing')}
            </p>
          )}
          {/* Kompyuterda (D_W_Obuna) "Keyinroq" yonida, oʻngda. */}
          <div className="flex flex-col md:flex-row md:justify-end md:gap-3">
            <Button variant="secondary" className="min-h-13 max-md:hidden" onClick={onClose}>
              {t('create.subscribeLater')}
            </Button>
            <Button className="min-h-13 md:px-6" disabled={checking} onClick={onCheck}>
              {t('create.subscribeCheck')}
            </Button>
          </div>
        </div>
      }
    >
      <ul className="flex flex-col gap-2 px-2">
        {channels.map((channel) => {
          const url = channelUrl(channel)
          return (
            <li
              key={channel}
              className="flex items-center justify-between gap-3 rounded-md border border-line px-4 py-3"
            >
              <span className="min-w-0 truncate text-body-strong">{channel}</span>
              {url && (
                <a
                  href={url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-md bg-brand-soft px-4 text-body-strong text-brand-strong"
                >
                  <Send aria-hidden="true" size={16} />
                  {t('create.subscribeOpen')}
                </a>
              )}
            </li>
          )
        })}
      </ul>
    </Sheet>
  )
}

/** W_Obuna / D_W_Obuna "band" holati (`busy`): qaysi taqdimot tayyorlanayotgani va jarayoni. */
export function BusySheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const t = useT()
  const active = useActiveDeck(open)
  const deck = active.data ?? null

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={t('create.busyTitle')}
      description={t('create.busyText')}
      footer={
        <div className="flex flex-col gap-1 md:flex-row-reverse md:justify-start md:gap-3">
          {deck && (
            <Link
              to={`/taqdimot/${deck.id}`}
              className="flex min-h-14 items-center justify-center rounded-md bg-brand px-6 text-body-strong font-bold text-on-brand hover:bg-brand-strong md:min-h-13"
            >
              {t('create.busyWatch')}
            </Link>
          )}
          <Button
            variant={deck ? 'ghost' : 'secondary'}
            className={`min-h-12 md:min-h-13 ${deck ? 'md:border md:border-line md:bg-surface-raised md:text-ink md:hover:bg-surface-sunken' : ''}`}
            onClick={onClose}
          >
            {t('create.busyOk')}
          </Button>
        </div>
      }
    >
      {deck && <ActiveDeckCard deck={deck} />}
    </Sheet>
  )
}

function ActiveDeckCard({ deck }: { deck: WebGeneration }) {
  const t = useT()
  const planReady = deck.status === 'outline_ready'
  const step =
    deck.status === 'rendering'
      ? 'rendering'
      : (deck.progress?.step ?? (deck.status === 'queued' ? 'queued' : null))
  const slide = deck.progress?.slide
  const slides = deck.progress?.slides
  const writing =
    step === 'step_writing' && slide && slides ? { slide: Math.min(slide, slides), slides } : null

  return (
    <Link
      to={`/taqdimot/${deck.id}`}
      className="mx-2 flex flex-col gap-2.5 rounded-md bg-surface px-4 py-3.5 text-ink hover:bg-surface-sunken md:px-5 md:py-4"
    >
      <span className="flex justify-between gap-3">
        <span className="min-w-0 truncate text-body-strong font-bold">{deck.topic}</span>
        {writing && (
          <span className="shrink-0 text-caption text-brand-strong">
            {writing.slide}/{writing.slides}
          </span>
        )}
      </span>
      <span aria-hidden="true" className="h-1.5 overflow-hidden rounded-pill bg-surface-sunken">
        {writing ? (
          <span
            className="block h-full rounded-pill bg-brand transition-[width] duration-500"
            // Dinamik kenglik — inline style ruxsat etilgan yagona holat.
            style={{ width: `${Math.round((writing.slide / writing.slides) * 100)}%` }}
          />
        ) : (
          <span
            className={`block h-full rounded-pill bg-brand ${planReady ? 'w-full' : 'w-1/3 animate-pulse'}`}
          />
        )}
      </span>
      <span className="text-caption text-ink-muted">
        {planReady ? t('library.planReady') : t('create.busyStep', { step: stepText(step, t) })}
      </span>
    </Link>
  )
}
