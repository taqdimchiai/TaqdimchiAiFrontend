import { ArrowRight, Check, ChevronLeft, ChevronRight, Minus, Paperclip, Plus } from 'lucide-react'
import { useState, type ReactNode, type Ref } from 'react'
import type { Purpose, TopicVerdict, WebPricing } from '@/api/types'
import { FlowSteps } from '@/components/flow-steps'
import { Logo } from '@/components/logo'
import { Button } from '@/components/ui/button'
import { useT, type MessageKey } from '@/i18n'
import { formatSom } from '@/lib/format'
import { slidesLabel } from '@/lib/labels'
import { choiceFor, GRADES, slideChoices, type SlideChoice } from './use-create'

/** Savol sarlavhasi: fokus shu yerga koʻchadi — ekran oʻquvchi yangi savolni oʻqiydi. */
export function StepHeading({
  ref,
  title,
  lead,
}: {
  ref: Ref<HTMLHeadingElement>
  title: string
  lead?: string
}) {
  return (
    <div className="flex flex-col gap-2 px-1 md:px-0">
      <h1 ref={ref} tabIndex={-1} className="text-h2 focus:outline-none md:text-h1">
        {title}
      </h1>
      {lead && <p className="text-body text-ink-muted">{lead}</p>}
    </div>
  )
}

/**
 * Usta tepasi. Kompyuter: «Orqaga» + bosqichlar + «Savol N / M» va chiziq.
 * Telefon: ortga ikonka (1-savolda logotip) + «Savol N / M», ostida bosqichlar.
 */
export function WizardHeader({
  onBack,
  label,
  progress,
}: {
  onBack: (() => void) | null
  label: string
  progress: number
}) {
  const t = useT()
  return (
    <div className="flex flex-col gap-4 md:gap-6">
      <header className="flex min-h-11 items-center justify-between gap-3 px-1 md:hidden">
        {onBack ? (
          <button
            type="button"
            onClick={onBack}
            aria-label={t('create.prevQuestion')}
            className="-ml-2 flex size-11 items-center justify-center rounded-md text-ink hover:bg-surface-sunken"
          >
            <ChevronLeft aria-hidden="true" size={22} strokeWidth={2} />
          </button>
        ) : (
          <Logo className="h-7 w-auto text-ink" />
        )}
        <span className="text-caption text-ink-muted">{label}</span>
      </header>

      <FlowSteps step={1} className="px-1 md:hidden" />

      <div className="hidden flex-wrap items-center gap-4 md:flex">
        {onBack && (
          <Button variant="secondary" onClick={onBack} className="gap-1.5 pr-3.5 pl-2.5">
            <ChevronLeft aria-hidden="true" size={20} strokeWidth={2} />
            {t('create.back')}
          </Button>
        )}
        <FlowSteps step={1} />
        <span className="ml-auto text-body-strong whitespace-nowrap text-ink-muted">{label}</span>
      </div>
      <div aria-hidden="true" className="hidden h-1 overflow-hidden rounded-pill bg-line md:block">
        {/* Dinamik kenglik — inline stil ruxsat etilgan yagona holat. */}
        <span className="block h-full rounded-pill bg-brand" style={{ width: `${progress}%` }} />
      </div>
    </div>
  )
}

/** Oldingi javoblar — bosilsa oʻsha savolga qaytadi. */
export function AnswerPills({ answers }: { answers: { label: string; go: () => void }[] }) {
  if (answers.length === 0) return null
  return (
    <ul className="flex flex-wrap gap-2 px-1 md:px-0">
      {answers.map(({ label, go }) => (
        <li key={label} className="max-w-full">
          <button
            type="button"
            onClick={go}
            className="inline-flex min-h-11 max-w-full items-center gap-1.5 rounded-pill border border-line bg-surface-raised px-3 text-caption text-ink hover:bg-surface-sunken md:min-h-9"
          >
            <Check
              aria-hidden="true"
              size={14}
              strokeWidth={2.5}
              className="shrink-0 text-success"
            />
            <span className="truncate">{label}</span>
          </button>
        </li>
      ))}
    </ul>
  )
}

/** Tugallanmagan buyurtma: davom ettirish yoki yangidan boshlash. */
export function DraftBanner({
  summary,
  onResume,
  onDismiss,
}: {
  summary: string
  onResume: () => void
  onDismiss: () => void
}) {
  const t = useT()
  return (
    <section
      aria-label={t('create.draftTitle')}
      className="flex flex-col gap-2.5 rounded-lg bg-brand-soft px-4 py-3.5"
    >
      <span className="flex flex-col gap-0.5">
        <span className="text-caption text-brand-strong">{t('create.draftTitle')}</span>
        <span className="text-body-strong text-ink">{summary}</span>
      </span>
      <div className="flex flex-wrap gap-1">
        <Button onClick={onResume}>{t('create.draftResume')}</Button>
        <button
          type="button"
          onClick={onDismiss}
          className="min-h-11 rounded-md px-2 text-body-strong text-brand-strong hover:bg-surface-raised"
        >
          {t('create.draftDismiss')}
        </button>
      </div>
    </section>
  )
}

/** Katta tanlov kartasi (maqsad, hajm). */
function Card({
  on,
  onPick,
  title,
  sub,
  trailing,
}: {
  on: boolean
  onPick: () => void
  title: string
  sub?: string
  trailing: ReactNode
}) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={on}
      onClick={onPick}
      className={`flex min-h-16 w-full items-center gap-3 rounded-lg border-2 px-4 py-2.5 text-left text-ink transition-colors md:min-h-18 md:px-5 md:py-3 ${
        on
          ? 'border-brand bg-brand-soft'
          : 'border-line-strong bg-surface-raised hover:bg-surface-sunken md:border-line'
      }`}
    >
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="text-body-strong">{title}</span>
        {sub && <span className="text-caption text-ink-muted">{sub}</span>}
      </span>
      {trailing}
    </button>
  )
}

/** N_Yaratish dagi tartib; roʻyxatda yoʻq (yangi) janr — oxirida, API tartibida. */
const PURPOSE_ORDER: readonly Purpose[] = [
  'himoya_bmi',
  'himoya_kurs',
  'himoya_magistr',
  'amaliyot',
  'topshiriq',
  'dars_maktab',
  'dars_oliy',
  'ochiq_dars',
  'erkin',
]

function purposeRank(purpose: Purpose) {
  const index = PURPOSE_ORDER.indexOf(purpose)
  return index === -1 ? PURPOSE_ORDER.length : index
}

/** Tanlovda himoyalar «… uchun» bilan (N_Yaratish); kutubxona va tarixda — qisqa nom. */
const PICK_LABEL: Partial<Record<Purpose, MessageKey>> = {
  himoya_bmi: 'purposePick.himoya_bmi',
  himoya_kurs: 'purposePick.himoya_kurs',
  himoya_magistr: 'purposePick.himoya_magistr',
}

/** 1-savol: «Taqdimot nima uchun?» — tanlash keyingi savolga oʻtkazadi. */
export function PurposeStep({
  purposes,
  role,
  value,
  onPick,
}: {
  purposes: readonly { key: Purpose; role: string | null }[]
  role: string | null
  value: Purpose | null
  onPick: (purpose: Purpose) => void
}) {
  const t = useT()
  // Rol maʼlum boʻlsa — oʻziniki va hammaniki; havola qolganini ochadi (rol oynasi — #284).
  const [all, setAll] = useState(
    () =>
      value !== null &&
      purposes.some((it) => it.key === value && role && it.role && it.role !== role),
  )
  const shown = purposes
    .filter((it) => all || !role || !it.role || it.role === role)
    // `toSorted` emas: eski Android WebView'larida yoʻq.
    .sort((a, b) => purposeRank(a.key) - purposeRank(b.key))

  return (
    <>
      <div
        role="radiogroup"
        aria-label={t('create.purposeTitle')}
        className="grid gap-3 md:grid-cols-2"
      >
        {shown.map(({ key }) => (
          <Card
            key={key}
            on={key === value}
            onPick={() => onPick(key)}
            title={t(PICK_LABEL[key] ?? `purpose.${key}`)}
            sub={t(`purposeHint.${key}`)}
            trailing={
              <ChevronRight
                aria-hidden="true"
                size={18}
                strokeWidth={2}
                className="text-ink-muted"
              />
            }
          />
        ))}
      </div>
      {shown.length < purposes.length && (
        <button
          type="button"
          onClick={() => setAll(true)}
          className="min-h-11 self-start px-2 text-body-strong text-brand-strong"
        >
          {t(role === 'oqituvchi' ? 'create.otherRoleStudent' : 'create.otherRoleTeacher')}
        </button>
      )}
    </>
  )
}

/** Mavzu kartasi: matn, material qoʻshish va kompyuterda «Davom etish» ichida. */
export function TopicCard({
  topic,
  onTopic,
  refused,
  fileRow,
  onAddFile,
  next,
}: {
  topic: string
  onTopic: (value: string) => void
  refused: boolean
  fileRow: ReactNode
  onAddFile: () => void
  next: ReactNode
}) {
  const t = useT()
  return (
    <div
      className={`flex flex-col rounded-lg border-2 bg-surface-raised ring-brand-soft transition-shadow has-[textarea:focus-visible]:ring-4 ${
        refused ? 'border-danger' : 'border-brand'
      }`}
    >
      <label className="flex flex-col">
        <span className="sr-only">{t('create.topicLabel')}</span>
        <textarea
          name="topic"
          rows={4}
          maxLength={300}
          value={topic}
          placeholder={t('create.topicPlaceholder')}
          onChange={(event) => onTopic(event.target.value)}
          aria-invalid={refused || undefined}
          className="resize-none bg-transparent px-4 pt-4 pb-2 text-body text-ink placeholder:text-ink-muted focus-visible:outline-none md:px-6 md:pt-6 md:text-h3 md:font-normal"
        />
      </label>
      <div className="flex flex-col gap-2 px-2 pb-2 md:px-4 md:pb-4">
        {fileRow}
        <div className="flex items-center gap-2">
          {!fileRow && (
            <button
              type="button"
              onClick={onAddFile}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-sm bg-surface px-3 text-caption text-ink"
            >
              <Paperclip aria-hidden="true" size={18} strokeWidth={1.75} />
              {t('create.addMaterial')}
              <span className="font-normal text-ink-muted">· {t('create.optional')}</span>
            </button>
          )}
          <span className="ml-auto hidden md:block">{next}</span>
        </div>
      </div>
    </div>
  )
}

/** Keyingi savolga tugma: kompyuterda «Davom etish», telefonda «Keyingi savol». */
export function NextButton({
  disabled,
  onClick,
  phone = false,
}: {
  disabled: boolean
  onClick: () => void
  phone?: boolean
}) {
  const t = useT()
  return (
    <Button
      disabled={disabled}
      onClick={onClick}
      className={phone ? 'min-h-14 w-full md:hidden' : 'min-h-12 px-5.5'}
    >
      {t(phone ? 'create.nextQuestion' : 'create.next')}
      <ArrowRight aria-hidden="true" size={18} strokeWidth={2} />
    </Button>
  )
}

/** W_Mavzu: tekshirilmoqda / rad etildi / qisqartirildi. */
export function TopicNote({
  verdict,
  checking,
}: {
  verdict: TopicVerdict | undefined
  checking: boolean
}) {
  const t = useT()
  if (checking) {
    return (
      <p role="status" className="px-1 text-caption text-ink-muted">
        {t('create.checking')}
      </p>
    )
  }
  if (verdict?.outcome === 'refused') {
    return (
      <div role="alert" className="flex flex-col gap-0.5 px-1">
        <p className="text-body-strong text-danger">{t('create.topicRefused')}</p>
        <p className="text-caption text-ink-muted">{t('create.topicRefusedHelp')}</p>
      </div>
    )
  }
  if (verdict?.outcome === 'trimmed') {
    return (
      <div role="status" className="flex flex-col gap-1 rounded-md bg-brand-soft px-4 py-3">
        <p className="text-caption text-brand-strong">{t('create.topicTrimmed')}</p>
        <p className="text-body-strong text-ink">{verdict.topic}</p>
        <p className="text-caption text-ink-muted">{t('create.topicTrimmedHelp')}</p>
      </div>
    )
  }
  return null
}

/** «Qaysi sinf uchun?» — maktab darsi va ochiq darsda. */
export function GradeStep({
  value,
  onPick,
}: {
  value: number | null
  onPick: (grade: number) => void
}) {
  const t = useT()
  return (
    <div
      role="radiogroup"
      aria-label={t('create.gradeTitle')}
      className="grid grid-cols-4 gap-3 md:grid-cols-6"
    >
      {GRADES.map((grade) => {
        const on = grade === value
        return (
          <button
            key={grade}
            type="button"
            role="radio"
            aria-checked={on}
            aria-label={t('create.grade', { grade })}
            onClick={() => onPick(grade)}
            className={`h-16 rounded-lg border-2 text-h3 md:h-18 ${
              on
                ? 'border-brand bg-brand-soft text-brand-strong'
                : 'border-line-strong bg-surface-raised text-ink hover:bg-surface-sunken md:border-line'
            }`}
          >
            {grade}
          </button>
        )
      })}
    </div>
  )
}

/**
 * «Nechta slayd?» — `GET /pricing` tierlari narxi bilan; tavsiya — `default_slide_count`
 * tushgan tier. Tier yoʻq boʻlsa — oraliqda istalgan son va «Davom etish».
 */
export function SizeStep({
  pricing,
  value,
  onPick,
  onNext,
}: {
  pricing: WebPricing
  value: SlideChoice | null
  onPick: (count: number, advance: boolean) => void
  onNext: () => void
}) {
  const t = useT()
  const tiers = slideChoices(pricing)
  const recommended = choiceFor(pricing, pricing.default_slide_count).count

  if (tiers.length > 0) {
    return (
      <div role="radiogroup" aria-label={t('create.sizeTitle')} className="flex flex-col gap-3">
        {tiers.map((tier) => (
          <Card
            key={tier.count}
            on={tier.count === value?.count}
            onPick={() => onPick(tier.count, true)}
            title={slidesLabel(tier, t)}
            sub={tier.count === recommended ? t('create.recommended') : undefined}
            trailing={<span className="text-body-strong">{formatSom(tier.price, t)}</span>}
          />
        ))}
      </div>
    )
  }

  const current = value ?? choiceFor(pricing, pricing.default_slide_count)
  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-4 rounded-lg border border-line bg-surface-raised px-4 py-4">
        <Button
          variant="secondary"
          aria-label={t('create.fewer')}
          disabled={current.count <= pricing.min_slide_count}
          onClick={() => onPick(current.count - 1, false)}
          className="size-12 px-0"
        >
          <Minus aria-hidden="true" size={20} />
        </Button>
        <span className="flex flex-col items-center" aria-live="polite">
          <span className="text-h2">{slidesLabel(current, t)}</span>
          <span className="text-caption text-ink-muted">{formatSom(current.price, t)}</span>
        </span>
        <Button
          variant="secondary"
          aria-label={t('create.more')}
          disabled={current.count >= pricing.max_slide_count}
          onClick={() => onPick(current.count + 1, false)}
          className="size-12 px-0"
        >
          <Plus aria-hidden="true" size={20} />
        </Button>
      </div>
      <div className="flex justify-end">
        <Button
          className="min-h-14 w-full md:min-h-12 md:w-auto"
          onClick={() => {
            if (!value) onPick(current.count, false)
            onNext()
          }}
        >
          {t('create.next')}
          <ArrowRight aria-hidden="true" size={18} strokeWidth={2} />
        </Button>
      </div>
    </div>
  )
}
