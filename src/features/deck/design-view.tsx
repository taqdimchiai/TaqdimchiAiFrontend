import { ChevronRight } from 'lucide-react'
import { useId, useState } from 'react'
import { ApiError, errorMessage } from '@/api/errors'
import type { Density, WebApprove, WebGeneration, WebMe, WebPricing } from '@/api/types'
import { TemplateGallery } from '@/components/template-gallery'
import { TitleSheet } from '@/components/title-sheet'
import { TopupForm } from '@/components/topup-form'
import { Button } from '@/components/ui/button'
import { Sheet } from '@/components/ui/sheet'
import { useT } from '@/i18n'
import { formatSom } from '@/lib/format'
import { purposeLabel, slidesLabel } from '@/lib/labels'
import { formFields } from '@/lib/me'
import { FlowHeader } from './deck-parts'
import { useApprove } from './use-deck'

const DENSITIES: readonly Density[] = ['qisqa', 'orta', 'batafsil']

function orderedChoice(state: unknown): { density: Density | null; aiImages: boolean | null } {
  const data = (state ?? {}) as { density?: unknown; aiImages?: unknown }
  return {
    density: DENSITIES.find((it) => it === data.density) ?? null,
    aiImages: data.aiImages === true ? true : null,
  }
}

/**
 * D_Dizayn (yaratish rejimi) va N_Dizayn: shablon, "Qoʻshimcha" (matn hajmi, AI rasm, titul),
 * narx va "Tayyorlash" (`approve`). Tanlanmagan narsa yuborilmaydi — buyurtmadagisi qoladi.
 */
export function DesignView({
  deck,
  me,
  pricing,
  onBack,
  onApproved,
  ordered,
}: {
  deck: WebGeneration
  me: WebMe
  pricing: WebPricing
  onBack: () => void
  onApproved: () => void
  /** Yaratish sahifasidan `navigate` holati: buyurtmada tanlangan matn zichligi va AI rasm. */
  ordered?: unknown
}) {
  const t = useT()
  const approve = useApprove(deck.id)
  const [template, setTemplate] = useState<string>(deck.template)
  // `WebGeneration` matn hajmi va AI rasmni qaytarmaydi: yaratishda tanlangani `navigate` holatida
  // keladi (sahifa yangilansa yoʻqoladi — unda backend standarti koʻrsatiladi, buyurtmadagisi qoladi).
  const [density, setDensity] = useState<Density | null>(() => orderedChoice(ordered).density)
  const [aiImages, setAiImages] = useState<boolean | null>(() => orderedChoice(ordered).aiImages)
  const [sheet, setSheet] = useState<'extra' | 'title' | 'noFunds' | null>(null)

  const aiOnSale = pricing.ai_images_price > 0
  const extraSummary = t('deck.extraSummary', {
    density: t(`density.${density ?? 'orta'}`),
    ai: aiImages ? t('deck.yes') : t('deck.no'),
  })
  const titleSummary =
    formFields(me)
      .map((field) => me.profile[field]?.trim())
      .filter(Boolean)
      .slice(0, 3)
      .join(' · ') || t('deck.titleEmpty')

  const make = () => {
    const choice: WebApprove = {}
    if (template !== deck.template) choice.template = template
    if (density) choice.density = density
    if (aiImages !== null) choice.ai_images = aiImages
    approve.mutate(choice, {
      onSuccess: onApproved,
      onError: (error) => {
        if (error instanceof ApiError && error.refusal === 'no_funds') setSheet('noFunds')
      },
    })
  }

  const wallet = me.balance + me.cashback
  const densityId = useId()
  const extra = () => (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-2">
        <span id={densityId} className="px-1 text-caption text-ink-muted">
          {t('deck.density')}
        </span>
        <div
          role="radiogroup"
          aria-labelledby={densityId}
          className="grid grid-cols-3 gap-1 rounded-md bg-surface-sunken p-1"
        >
          {DENSITIES.map((value) => {
            const on = (density ?? 'orta') === value
            return (
              <button
                key={value}
                type="button"
                role="radio"
                aria-checked={on}
                onClick={() => setDensity(value)}
                className={`min-h-11 rounded-sm text-body-strong ${
                  on ? 'bg-surface-raised text-ink' : 'text-ink-muted'
                }`}
              >
                {t(`density.${value}`)}
              </button>
            )
          })}
        </div>
      </div>
      {aiOnSale && (
        <label className="flex min-h-16 cursor-pointer items-center gap-3 rounded-md bg-surface-sunken px-4 py-2">
          <span className="flex flex-1 flex-col">
            <span className="text-body-strong">{t('deck.aiImages')}</span>
            <span className="text-caption text-ink-muted">
              {t('deck.aiImagesHint', { price: formatSom(pricing.ai_images_price, t) })}
            </span>
          </span>
          <input
            type="checkbox"
            checked={aiImages ?? false}
            onChange={(event) => setAiImages(event.target.checked)}
            className="size-6 accent-brand"
          />
        </label>
      )}
      <button
        type="button"
        onClick={() => setSheet('title')}
        className="flex min-h-16 items-center gap-3 rounded-md bg-surface-sunken py-2 pr-3 pl-4 text-left"
      >
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="text-body-strong">{t('deck.titlePage')}</span>
          <span className="truncate text-caption text-ink-muted">{titleSummary}</span>
        </span>
        <span className="text-caption text-brand-strong">{t('deck.change')}</span>
      </button>
    </div>
  )

  return (
    <div className="mx-auto flex w-full max-w-300 flex-col gap-4 pb-44 md:gap-7 md:pb-0">
      <FlowHeader step={3} back={{ label: t('deck.backToPlan'), onClick: onBack }} />

      {/* Kompyuterda ikki ustun: chapda sarlavha va katta koʻrinish, oʻngda tanlov, qoʻshimcha, narx. */}
      <div className="flex flex-col gap-4 md:grid md:grid-cols-[minmax(0,1fr)_minmax(0,380px)] md:items-start md:gap-x-8 md:gap-y-5">
        <h1 className="px-1 text-h2 md:col-start-1 md:row-start-1 md:px-0 md:text-h1">
          {t('deck.designTitle')}
        </h1>
        <TemplateGallery
          purpose={deck.purpose}
          value={template}
          onPick={setTemplate}
          previewNote={t('deck.designNote')}
          previewClass="md:col-start-1 md:row-span-3 md:row-start-2"
          pickerClass="md:col-start-2 md:row-start-1 md:row-span-2"
        />

        <div className="flex min-w-0 flex-col gap-5 md:col-start-2 md:row-start-3">
          {/* Telefonda — oyna (N_Qoshimcha), kompyuterda — joyida ochiladigan blok. */}
          <button
            type="button"
            onClick={() => setSheet('extra')}
            className="flex min-h-14 items-center gap-3 rounded-md border border-line bg-surface-raised py-2 pr-3 pl-4 text-left md:hidden"
          >
            <span className="flex flex-1 flex-col">
              <span className="text-body-strong">{t('deck.extra')}</span>
              <span className="text-caption text-ink-muted">{extraSummary}</span>
            </span>
            <ChevronRight aria-hidden="true" size={18} className="text-ink-muted" />
          </button>
          <details className="hidden rounded-lg border border-line bg-surface-raised md:block">
            <summary className="flex min-h-14 cursor-pointer list-none flex-col justify-center px-4">
              <span className="text-body-strong">{t('deck.extra')}</span>
              <span className="text-caption text-ink-muted">{extraSummary}</span>
            </summary>
            <div className="px-4 pt-1 pb-4">{sheet !== 'extra' && extra()}</div>
          </details>

          <div className="fixed inset-x-0 bottom-above-nav z-10 flex flex-col gap-2 border-t border-line bg-surface-raised px-4 pt-3 pb-3 md:static md:gap-3 md:rounded-lg md:border-0 md:bg-ink md:p-5 md:text-surface dark:md:bg-surface-sunken dark:md:text-ink">
            <div className="hidden items-baseline justify-between gap-3 md:flex">
              <span className="text-caption text-surface/70 dark:text-ink-muted">
                {purposeLabel(deck.purpose, t)} ·{' '}
                {slidesLabel({ count: deck.slide_count, max: deck.slide_max }, t)}
              </span>
              <span className="text-h3">{formatSom(deck.charge, t)}</span>
            </div>
            {approve.isError &&
              !(approve.error instanceof ApiError && approve.error.refusal === 'no_funds') && (
                <p role="alert" className="text-caption text-danger">
                  {errorMessage(approve.error, t)}
                </p>
              )}
            <Button
              className="min-h-14 px-5 md:min-h-13"
              disabled={approve.isPending}
              onClick={make}
            >
              <span className="flex-1 text-left md:flex-none">{t('deck.make')}</span>
              <span className="md:hidden">{formatSom(deck.charge, t)}</span>
            </Button>
            <p className="text-center text-caption text-ink-muted md:text-surface/70 dark:md:text-ink-muted">
              {aiImages
                ? t('deck.aiPriceNote')
                : t('deck.payNote', { balance: formatSom(wallet, t) })}
            </p>
          </div>
        </div>
      </div>

      <Sheet
        open={sheet === 'extra'}
        onClose={() => setSheet(null)}
        title={t('deck.extra')}
        footer={
          <Button variant="secondary" className="min-h-13 w-full" onClick={() => setSheet(null)}>
            {t('deck.done')}
          </Button>
        }
      >
        <div className="px-2">{extra()}</div>
      </Sheet>
      <TitleSheet
        open={sheet === 'title'}
        onClose={() => setSheet(null)}
        me={me}
        onSaved={() => setSheet(null)}
      />
      <NoFundsSheet
        open={sheet === 'noFunds'}
        onClose={() => setSheet(null)}
        charge={deck.charge}
        wallet={wallet}
        deckId={deck.id}
      />
    </div>
  )
}

/**
 * N_Balans: narx, hisob, farq va shu yerning oʻzida toʻldirish. Reja `outline_ready` da
 * kutib turadi; toʻlovdan keyin N_Tolov shu taqdimotga qaytaradi.
 */
function NoFundsSheet({
  open,
  onClose,
  charge,
  wallet,
  deckId,
}: {
  open: boolean
  onClose: () => void
  charge: number
  wallet: number
  deckId: string
}) {
  const t = useT()
  const rows: [string, number, string?][] = [
    [t('deck.price'), charge],
    [t('deck.wallet'), wallet],
    [t('deck.short'), Math.max(charge - wallet, 0), 'text-danger'],
  ]
  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={t('deck.noFundsTitle')}
      description={t('deck.noFundsText')}
    >
      <dl className="mx-2 divide-y divide-surface-sunken rounded-md border border-line">
        {rows.map(([label, amount, tone]) => (
          <div key={label} className="flex items-center justify-between gap-3 px-4 py-3">
            <dt className="text-body text-ink-muted">{label}</dt>
            <dd className={`text-body-strong ${tone ?? 'text-ink'}`}>{formatSom(amount, t)}</dd>
          </div>
        ))}
      </dl>
      <div className="px-2 pt-4">
        <TopupForm
          variant="sheet"
          need={Math.max(charge - wallet, 1)}
          returnTo={`/taqdimot/${deckId}`}
        />
      </div>
    </Sheet>
  )
}
