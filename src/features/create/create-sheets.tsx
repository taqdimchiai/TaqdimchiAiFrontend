import { Send } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Sheet } from '@/components/ui/sheet'
import { useT } from '@/i18n'
import { safeExternalUrl } from '@/lib/external-url'

/** N_TitulBosh: himoyada titul boʻsh — toʻldirish yoki titulsiz davom etish. */
export function TitleEmptySheet({
  open,
  onClose,
  onFill,
  onSkip,
}: {
  open: boolean
  onClose: () => void
  onFill: () => void
  onSkip: () => void
}) {
  const t = useT()
  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={t('create.titleEmpty')}
      footer={
        <div className="flex flex-col gap-1">
          <Button className="min-h-13" onClick={onFill}>
            {t('create.titleFill')}
          </Button>
          <Button variant="ghost" onClick={onSkip}>
            {t('create.titleSkip')}
          </Button>
        </div>
      }
    >
      <p className="px-3 text-body text-ink-muted">{t('create.titleEmptyText')}</p>
    </Sheet>
  )
}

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
          <Button className="min-h-13" disabled={checking} onClick={onCheck}>
            {t('create.subscribeCheck')}
          </Button>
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

/** W_Obuna "band" holati (`busy`). */
export function BusySheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const t = useT()
  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={t('create.busyTitle')}
      footer={
        <Button variant="secondary" className="min-h-13 w-full" onClick={onClose}>
          {t('create.busyOk')}
        </Button>
      }
    >
      <p className="px-3 text-body text-ink-muted">{t('create.busyText')}</p>
    </Sheet>
  )
}
