import { useT } from '@/i18n'
import { Button } from './ui/button'
import { Sheet } from './ui/sheet'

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
