import { useState } from 'react'
import { ApiError, errorMessage } from '@/api/errors'
import type { Density, WebApprove, WebGeneration, WebMe, WebPricing } from '@/api/types'
import { useHidePhoneNav } from '@/components/phone-nav'
import { TemplateGallery } from '@/components/template-gallery'
import { TitleEmptySheet } from '@/components/title-empty-sheet'
import { TitleSheet } from '@/components/title-sheet'
import { TopupForm } from '@/components/topup-form'
import { Button } from '@/components/ui/button'
import { Sheet } from '@/components/ui/sheet'
import { useT } from '@/i18n'
import { templateName } from '@/lib/catalog'
import { formatSom } from '@/lib/format'
import { deckLanguageLabel, isDefence, purposeLabel, slidesLabel } from '@/lib/labels'
import { isTitleEmpty } from '@/lib/me'
import { FlowHeader } from './deck-parts'
import { useApprove } from './use-deck'

const DENSITIES: readonly Density[] = ['qisqa', 'orta', 'batafsil']

interface OrderedChoice {
  template: string | null
  density: Density | null
  aiImages: boolean | null
  titleAsked: boolean
}

/** Yaratish sahifasidan `navigate` holati; sahifa yangilansa yoʻqoladi — unda nomaʼlum. */
function orderedChoice(state: unknown): OrderedChoice {
  const data = (state ?? {}) as {
    template?: unknown
    density?: unknown
    aiImages?: unknown
    titleAsked?: unknown
  }
  return {
    // N_Tolov "Dizaynni oʻzgartirish": toʻlovdan oldin tanlangan shablon.
    template: typeof data.template === 'string' && data.template ? data.template : null,
    density: DENSITIES.find((it) => it === data.density) ?? null,
    aiImages: typeof data.aiImages === 'boolean' ? data.aiImages : null,
    titleAsked: data.titleAsked === true,
  }
}

/**
 * D_Dizayn (yaratish rejimi) va N_Dizayn: shablon, buyurtma xulosasi, jami narx va "Tayyorlash"
 * (`approve`). Matn hajmi, AI rasm va titul yaratishda tanlanadi — bu yerda faqat koʻrsatiladi;
 * `approve` ga faqat oʻzgargan shablon ketadi, qolgani buyurtmadagicha qoladi.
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
  /** Yaratish sahifasidan `navigate` holati: matn zichligi, AI rasm, titul soʻralganmi. */
  ordered?: unknown
}) {
  const t = useT()
  const approve = useApprove(deck.id)
  const [choice] = useState(() => orderedChoice(ordered))
  const [template, setTemplate] = useState<string>(choice.template ?? deck.template)
  const [titleAsked, setTitleAsked] = useState(choice.titleAsked)
  const [sheet, setSheet] = useState<'titleEmpty' | 'title' | 'noFunds' | null>(null)
  // Oqim ichida pastki menyu yoʻq — muqova kartalari va "Tayyorlash" paneliga joy.
  useHidePhoneNav(true)

  // `WebGeneration` AI rasm tanlovini qaytarmaydi: sotuvda boʻlmasa — yoʻq, aks holda buyurtmadagisi
  // (nomaʼlum boʻlsa xulosada koʻrsatilmaydi).
  const aiImages = pricing.ai_images_price > 0 ? choice.aiImages : false
  const titleEmpty = isTitleEmpty(me)
  const slides = slidesLabel({ count: deck.slide_count, max: deck.slide_max }, t)
  const aiPart = aiImages === null ? null : t(aiImages ? 'deck.summaryAi' : 'deck.summaryNoAi')
  const titlePart = t(titleEmpty ? 'deck.summaryNoTitle' : 'deck.summaryTitle')
  const densityPart =
    choice.density && t('deck.summaryDensity', { density: t(`density.${choice.density}`) })
  const phoneSummary = [slides, aiPart, titlePart].filter(Boolean).join(' · ')
  const deskSummary = [densityPart, aiPart, titlePart].filter(Boolean).join(' · ')

  const body: WebApprove = template !== deck.template ? { template } : {}

  const send = () => {
    approve.mutate(body, {
      onSuccess: onApproved,
      onError: (error) => {
        if (error instanceof ApiError && error.refusal === 'no_funds') setSheet('noFunds')
      },
    })
  }

  const make = () => {
    // Himoyada titul boʻsh: yaratishda soʻralmagan boʻlsa, tasdiqlashdan oldin bir marta (N_TitulBosh).
    if (isDefence(deck.purpose) && titleEmpty && !titleAsked) {
      setSheet('titleEmpty')
      return
    }
    send()
  }

  const titleDone = () => {
    setTitleAsked(true)
    setSheet(null)
    send()
  }

  const wallet = me.balance + me.cashback
  const total = formatSom(deck.charge, t)

  return (
    <div className="mx-auto flex w-full max-w-300 flex-col gap-4 pb-44 md:gap-7 md:pb-0">
      <FlowHeader step={3} back={{ label: t('deck.backToPlan'), onClick: onBack }} />

      {/* Kompyuterda ikki ustun: chapda sarlavha va katta muqova, oʻngda tanlov va jami narx.
          Telefonda katta muqova kartalari — alohida koʻrinish yoʻq (N_Dizayn). */}
      <div className="flex flex-col gap-4 md:grid md:grid-cols-[minmax(0,1fr)_minmax(0,380px)] md:items-start md:gap-x-8 md:gap-y-5">
        <h1 className="px-1 text-h2 md:col-start-1 md:row-start-1 md:px-0 md:text-h1">
          <span className="md:hidden">{t('deck.designPick')}</span>
          <span className="hidden md:inline">{t('deck.designTitle')}</span>
        </h1>
        <TemplateGallery
          purpose={deck.purpose}
          value={template}
          onPick={setTemplate}
          layout="cards"
          previewNote={t('deck.designNote')}
          previewClass="md:col-start-1 md:row-span-3 md:row-start-2"
          pickerClass="md:col-start-2 md:row-start-1 md:row-span-2"
        />

        <div className="fixed inset-x-0 bottom-0 z-10 flex flex-col gap-2 border-t border-line bg-surface-raised px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] md:static md:col-start-2 md:row-start-3 md:gap-3 md:rounded-lg md:border-0 md:bg-ink md:p-5 md:text-surface dark:md:bg-surface-sunken dark:md:text-ink">
          <div className="flex justify-between gap-2 px-1 text-caption text-ink-muted md:hidden">
            <span>{phoneSummary}</span>
            <span className="shrink-0 font-bold text-ink">
              {t('deck.total')} {total}
            </span>
          </div>
          <div className="hidden items-baseline justify-between gap-3 md:flex">
            <span className="flex flex-col text-caption text-surface/70 dark:text-ink-muted">
              <span>
                {purposeLabel(deck.purpose, t)} · {slides} · {deckLanguageLabel(deck.language, t)}
              </span>
              <span>{deskSummary}</span>
            </span>
            <span className="flex shrink-0 flex-col items-end">
              <span className="text-caption text-surface/70 dark:text-ink-muted">
                {t('deck.total')}
              </span>
              <span className="text-h3">{total}</span>
            </span>
          </div>
          {approve.isError &&
            !(approve.error instanceof ApiError && approve.error.refusal === 'no_funds') && (
              <p role="alert" className="text-caption text-danger">
                {errorMessage(approve.error, t)}
              </p>
            )}
          <Button className="min-h-14 px-5 md:min-h-13" disabled={approve.isPending} onClick={make}>
            {t('deck.make')}
            <span className="md:hidden">{` · ${templateName(template)}`}</span>
          </Button>
          <p className="text-center text-caption text-ink-muted md:text-surface/70 dark:md:text-ink-muted">
            {aiImages
              ? t('deck.aiPriceNote')
              : t('deck.payNote', { balance: formatSom(wallet, t) })}
          </p>
        </div>
      </div>

      <TitleEmptySheet
        open={sheet === 'titleEmpty'}
        onClose={() => setSheet(null)}
        onFill={() => setSheet('title')}
        onSkip={titleDone}
      />
      <TitleSheet
        open={sheet === 'title'}
        onClose={() => setSheet(null)}
        me={me}
        saveLabel={t('deck.saveAndMake')}
        onSaved={titleDone}
      />
      <NoFundsSheet
        open={sheet === 'noFunds'}
        onClose={() => setSheet(null)}
        charge={deck.charge}
        wallet={wallet}
        deckId={deck.id}
        choice={body}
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
  choice,
}: {
  open: boolean
  onClose: () => void
  charge: number
  wallet: number
  deckId: string
  /** Dizayn ekranidagi tanlov — N_Tolov toʻlovdan keyin shu bilan `approve` yuboradi. */
  choice: WebApprove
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
          deck={{ id: deckId, choice }}
        />
      </div>
    </Sheet>
  )
}
