import { ChevronDown, Paperclip, Sparkle, Wallet } from 'lucide-react'
import { useRef, useState, type ReactNode } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ApiError, errorMessage } from '@/api/errors'
import type { DeckLanguage, Purpose, TopicVerdict, WebMe, WebPricing } from '@/api/types'
import { FlowSteps } from '@/components/flow-steps'
import { Logo } from '@/components/logo'
import { PageSkeleton } from '@/components/page-skeleton'
import { TemplateGallery } from '@/components/template-gallery'
import { TitleSheet } from '@/components/title-sheet'
import { Button } from '@/components/ui/button'
import { Sheet } from '@/components/ui/sheet'
import { useLanguage, useT } from '@/i18n'
import { usePricing, usePurposes } from '@/lib/catalog'
import { formatSom } from '@/lib/format'
import { slidesLabel } from '@/lib/labels'
import { isTitleEmpty, useMe } from '@/lib/me'
import {
  BusySheet,
  GradeSheet,
  LanguageSheet,
  PurposeSheet,
  SlidesSheet,
  SubscribeSheet,
  TitleEmptySheet,
} from './create-sheets'
import { isAcceptedFile, problemOf, type Source, type SourceProblem } from './source'
import { FileInput, SourceDrop, SourceRow } from './source-field'
import {
  choiceFor,
  DEFENCES,
  FROM_DOCUMENT,
  GRADED,
  useCheckTopic,
  useCreateDeck,
  useUploadSource,
} from './use-create'

const TOPIC_MIN = 3
const TOPIC_MAX = 300

/** `/` — Main (kompyuter), N_Yaratish / N_Himoya / N_Dars (telefon) va ularning oynalari. */
export function CreatePage() {
  const t = useT()
  const me = useMe()
  const purposes = usePurposes()
  const pricing = usePricing()

  if (me.isPending || purposes.isPending || pricing.isPending) {
    return <PageSkeleton label={t('screen.create')} />
  }
  const failed = [me, purposes, pricing].find((query) => query.isError)
  if (failed || !me.data || !purposes.data || !pricing.data) {
    return (
      <div
        role="alert"
        className="mx-auto flex max-w-md flex-col items-center gap-4 py-16 text-center"
      >
        <p className="text-body text-ink">{errorMessage(failed?.error, t)}</p>
        <Button
          onClick={() => {
            void me.refetch()
            void purposes.refetch()
            void pricing.refetch()
          }}
        >
          {t('action.retry')}
        </Button>
      </div>
    )
  }
  return <CreateForm me={me.data} purposes={purposes.data} pricing={pricing.data} />
}

type SheetName =
  | 'purpose'
  | 'slides'
  | 'language'
  | 'grade'
  | 'titleEmpty'
  | 'title'
  | 'subscribe'
  | 'busy'
  | 'fast'

/** Interfeys tilidan taqdimot tili uchun boshlangʻich qiymat. */
const DECK_LANGUAGE_OF = { uz: 'uz', uz_cyrl: 'uz_cyrl', ru: 'ru' } as const

function CreateForm({
  me,
  purposes,
  pricing,
}: {
  me: WebMe
  purposes: readonly { key: Purpose; role: string | null }[]
  pricing: WebPricing
}) {
  const t = useT()
  const navigate = useNavigate()
  const { language: interfaceLanguage } = useLanguage()

  const [purpose, setPurpose] = useState<Purpose>('erkin')
  const [topic, setTopic] = useState('')
  const [source, setSource] = useState<Source | null>(null)
  const [pending, setPending] = useState<string | null>(null)
  const [problem, setProblem] = useState<SourceProblem | null>(null)
  const [slideCount, setSlideCount] = useState(pricing.default_slide_count)
  const [language, setLanguage] = useState<DeckLanguage>(DECK_LANGUAGE_OF[interfaceLanguage])
  const [grade, setGrade] = useState<number | null>(null)
  const [sheet, setSheet] = useState<SheetName | null>(null)
  const [subscribeMissing, setSubscribeMissing] = useState(false)

  const upload = useUploadSource()
  const check = useCheckTopic()
  const create = useCreateDeck()

  // Mavzu tekshiruvi natijalari matn boʻyicha: bir matn bir marta soʻraladi.
  const verdicts = useRef(new Map<string, TopicVerdict>())
  const refusedOnce = useRef<string | null>(null)
  // "Rejasiz, darhol fayl": tanlangan dizayn bilan `fast` buyurtma (titul/obuna oynalaridan keyin ham).
  const fastChoice = useRef<{ fast: true; template: string | null } | null>(null)
  const [fastTemplate, setFastTemplate] = useState<string | null>(null)
  const [shown, setShown] = useState<TopicVerdict & { text: string }>()

  const fromDocument = FROM_DOCUMENT.has(purpose)
  const choice = choiceFor(pricing, slideCount)
  const typed = topic.trim()
  const visibleVerdict = shown?.text === typed ? shown : undefined

  const fileInput = useRef<HTMLInputElement>(null)
  const openFile = () => fileInput.current?.click()
  const onFile = (file: File) => {
    setProblem(null)
    if (!isAcceptedFile(file.name)) {
      setPending(null)
      setProblem({ name: file.name, kind: 'format' })
      return
    }
    setPending(file.name)
    upload.mutate(file, {
      onSuccess: (uploaded) => {
        setPending(null)
        setSource({ id: uploaded.source_id, name: file.name, title: uploaded.title })
        // Himoya/hisobotda mavzu fayldan; erkin mavzuda material — yozilgan mavzu qoladi.
        if (fromDocument || !typed) setTopic(uploaded.title.slice(0, TOPIC_MAX))
      },
      onError: (error) => {
        setPending(null)
        setProblem(problemOf(file.name, error))
      },
    })
  }

  const removeSource = () => {
    setSource(null)
    setProblem(null)
  }

  /** `POST /topics/check`; tekshiruv ishlamasa — matn yozilganidek (`failed`). */
  const verdictFor = async (text: string): Promise<TopicVerdict> => {
    const known = verdicts.current.get(text)
    if (known) return known
    const verdict = await check
      .mutateAsync(text)
      .catch((): TopicVerdict => ({ topic: text, outcome: 'failed' }))
    verdicts.current.set(text, verdict)
    setShown({ ...verdict, text })
    return verdict
  }

  const checkOnLeave = () => {
    // Fayldan olingan sarlavha tekshirilmaydi — u mavzu emas, ish nomi.
    if (typed.length >= TOPIC_MIN && typed !== source?.title) void verdictFor(typed)
  }

  const submit = async ({ skipTitle = false } = {}) => {
    if (typed.length < TOPIC_MIN || (fromDocument && !source)) return
    let finalTopic = typed
    if (typed !== source?.title) {
      const verdict = await verdictFor(typed)
      if (verdict.outcome === 'refused') {
        // W_Mavzu: birinchi marta toʻxtatamiz; aynan shu matn yana yuborilsa — oʻtadi.
        if (refusedOnce.current !== typed) {
          refusedOnce.current = typed
          return
        }
      } else if (verdict.outcome !== 'failed' && verdict.topic.trim()) {
        finalTopic = verdict.topic.trim()
      }
    }
    if (!skipTitle && DEFENCES.has(purpose) && isTitleEmpty(me)) {
      setSheet('titleEmpty')
      return
    }
    create.mutate(
      {
        topic: finalTopic.slice(0, TOPIC_MAX),
        purpose,
        grade: GRADED.has(purpose) ? grade : null,
        language,
        slide_count: choice.count,
        source_id: source?.id ?? null,
        ...fastChoice.current,
      },
      {
        onSuccess: (deck) =>
          navigate(`/taqdimot/${deck.id}`, { state: { fast: Boolean(fastChoice.current) } }),
        onError: (error) => {
          if (!(error instanceof ApiError)) return
          if (error.refusal === 'not_subscribed') {
            setSubscribeMissing(sheet === 'subscribe')
            setSheet('subscribe')
          } else if (error.refusal === 'busy') {
            setSheet('busy')
          }
        },
      },
    )
  }

  const sheetError =
    create.error instanceof ApiError &&
    (create.error.refusal === 'not_subscribed' || create.error.refusal === 'busy')
  const busy = create.isPending || check.isPending || upload.isPending
  const canSubmit = typed.length >= TOPIC_MIN && (!fromDocument || Boolean(source)) && !busy

  const heading = fromDocument
    ? t('create.headingWork')
    : me.role === 'oqituvchi'
      ? t('create.headingLesson')
      : t('create.headingTopic')

  const fileName = pending ?? source?.name ?? problem?.name
  const fileRow = fileName ? (
    <SourceRow
      name={fileName}
      uploading={Boolean(pending)}
      problem={pending ? null : problem}
      onReplace={openFile}
      onRemove={pending ? undefined : removeSource}
    />
  ) : null

  return (
    <div className="mx-auto flex w-full max-w-200 flex-col gap-5 md:mt-10 md:gap-6">
      <FileInput ref={fileInput} onFile={onFile} />

      <header className="flex h-12 items-center justify-between px-1 md:hidden">
        <Logo className="h-7 w-auto text-ink" />
        <Link
          to="/balans"
          className="inline-flex min-h-10 items-center gap-1.5 rounded-pill border border-line bg-surface-raised px-3.5 text-caption text-ink"
        >
          <Wallet aria-hidden="true" size={16} className="text-brand" />
          {formatSom(me.balance, t)}
        </Link>
      </header>

      <FlowSteps step={1} className="px-1 md:px-0" />

      <div className="flex flex-col gap-2 px-1 md:px-0">
        <h1 className="text-h2 md:text-h1">{heading}</h1>
        <p className="hidden text-body text-ink-muted md:block">{t('create.lead')}</p>
      </div>

      <form
        noValidate
        onSubmit={(event) => {
          event.preventDefault()
          fastChoice.current = null
          void submit()
        }}
        className="flex flex-col gap-5"
      >
        <div
          className={`flex flex-col rounded-lg bg-surface-raised ring-brand-soft transition-shadow has-[textarea:focus-visible]:ring-4 ${
            visibleVerdict?.outcome === 'refused'
              ? 'border-2 border-danger'
              : 'border-2 border-brand'
          }`}
        >
          {fromDocument && !source ? (
            <div className="p-3 md:p-5">
              {fileRow ?? <SourceDrop onPick={openFile} />}
              {!fileRow && (
                <p className="mt-2 px-1 text-caption text-ink-muted">{t('create.workLead')}</p>
              )}
            </div>
          ) : (
            <>
              {fromDocument && <div className="px-3 pt-3 md:px-5 md:pt-5">{fileRow}</div>}
              <label className="flex flex-col">
                <span
                  className={
                    fromDocument ? 'px-4 pt-3 text-caption text-ink-muted md:px-6' : 'sr-only'
                  }
                >
                  {fromDocument ? t('create.topicFromFile') : t('create.topicLabel')}
                </span>
                <textarea
                  name="topic"
                  rows={fromDocument ? 2 : 4}
                  maxLength={TOPIC_MAX}
                  value={topic}
                  placeholder={t('create.topicPlaceholder')}
                  onChange={(event) => setTopic(event.target.value)}
                  onBlur={checkOnLeave}
                  aria-invalid={visibleVerdict?.outcome === 'refused' || undefined}
                  className={`resize-none bg-transparent px-4 pb-2 focus-visible:outline-none text-ink placeholder:text-ink-muted md:px-6 ${
                    fromDocument
                      ? 'pt-1 text-body'
                      : 'pt-4 text-body md:pt-6 md:text-h3 md:font-normal'
                  }`}
                />
              </label>
              {!fromDocument && (
                <div className="flex flex-col gap-2 px-2 pb-2 md:px-6">
                  {fileRow}
                  {!fileName && (
                    <div className="flex items-center justify-between">
                      <button
                        type="button"
                        onClick={openFile}
                        className="inline-flex min-h-11 items-center gap-1.5 rounded-sm bg-surface px-3 text-caption text-ink"
                      >
                        <Paperclip aria-hidden="true" size={18} strokeWidth={1.75} />
                        {t('create.addMaterial')}
                      </button>
                      <span className="pr-2 text-caption text-ink-muted">
                        {t('create.optional')}
                      </span>
                    </div>
                  )}
                </div>
              )}
            </>
          )}

          <div className="hidden flex-wrap items-center gap-2 border-t border-surface-sunken py-3 pr-4 pl-6 md:flex">
            <Chips
              purpose={purpose}
              grade={grade}
              slides={`${slidesLabel(choice, t)} · ${formatSom(choice.price, t)}`}
              language={language}
              open={setSheet}
            />
            <SubmitButton disabled={!canSubmit} className="ml-auto" />
          </div>
        </div>

        <TopicNote verdict={visibleVerdict} checking={check.isPending} />

        <div className="flex flex-wrap gap-2 md:hidden">
          <Chips
            purpose={purpose}
            grade={grade}
            slides={slidesLabel(choice, t)}
            language={language}
            open={setSheet}
          />
        </div>

        {create.isError && !sheetError && (
          <div
            role="alert"
            className="flex flex-wrap items-center gap-x-3 px-1 text-body text-danger"
          >
            {errorMessage(create.error, t)}
            {create.error instanceof ApiError && create.error.refusal === 'no_funds' && (
              <Link
                to="/balans"
                className="min-h-11 content-center text-body-strong text-brand-strong"
              >
                {t('create.topUp')}
              </Link>
            )}
          </div>
        )}

        <div className="md:hidden">
          <SubmitButton disabled={!canSubmit} className="w-full" />
        </div>
      </form>

      <button
        type="button"
        disabled={!canSubmit}
        onClick={() => setSheet('fast')}
        className="-mt-3 min-h-11 self-center px-2 text-body-strong text-brand-strong disabled:text-ink-muted md:mt-0"
      >
        {t('create.fast')}
      </button>

      <PurposeSheet
        open={sheet === 'purpose'}
        onClose={() => setSheet(null)}
        purposes={purposes}
        role={me.role}
        value={purpose}
        onPick={setPurpose}
      />
      <SlidesSheet
        open={sheet === 'slides'}
        onClose={() => setSheet(null)}
        pricing={pricing}
        value={choice}
        onPick={setSlideCount}
      />
      <LanguageSheet
        open={sheet === 'language'}
        onClose={() => setSheet(null)}
        value={language}
        onPick={setLanguage}
      />
      <GradeSheet
        open={sheet === 'grade'}
        onClose={() => setSheet(null)}
        value={grade}
        onPick={setGrade}
      />
      <TitleEmptySheet
        open={sheet === 'titleEmpty'}
        onClose={() => setSheet(null)}
        onFill={() => setSheet('title')}
        onSkip={() => {
          setSheet(null)
          void submit({ skipTitle: true })
        }}
      />
      <TitleSheet
        open={sheet === 'title'}
        onClose={() => setSheet(null)}
        me={me}
        onSaved={() => {
          setSheet(null)
          void submit({ skipTitle: true })
        }}
      />
      <SubscribeSheet
        open={sheet === 'subscribe'}
        onClose={() => setSheet(null)}
        channels={me.required_channels ?? []}
        missing={subscribeMissing}
        checking={create.isPending}
        onCheck={() => void submit({ skipTitle: true })}
      />
      <BusySheet open={sheet === 'busy'} onClose={() => setSheet(null)} />
      <Sheet
        open={sheet === 'fast'}
        onClose={() => setSheet(null)}
        title={t('create.fastTitle')}
        description={t('create.fastLead')}
        footer={
          <Button
            className="min-h-13 w-full"
            disabled={busy}
            onClick={() => {
              fastChoice.current = { fast: true, template: fastTemplate }
              setSheet(null)
              void submit()
            }}
          >
            {t('deck.make')} · {formatSom(choice.price, t)}
          </Button>
        }
      >
        <div className="px-2">
          <TemplateGallery
            purpose={purpose}
            value={fastTemplate}
            onPick={setFastTemplate}
            preview={false}
          />
        </div>
      </Sheet>
    </div>
  )
}

function SubmitButton({ disabled, className }: { disabled: boolean; className: string }) {
  const t = useT()
  return (
    <Button type="submit" disabled={disabled} className={`min-h-14 md:min-h-12 ${className}`}>
      <Sparkle aria-hidden="true" size={18} fill="currentColor" strokeWidth={0} />
      {t('create.submit')}
    </Button>
  )
}

function Chip({
  children,
  onClick,
  accent = false,
}: {
  children: ReactNode
  onClick: () => void
  accent?: boolean
}) {
  return (
    <button
      type="button"
      aria-haspopup="dialog"
      onClick={onClick}
      className={`inline-flex min-h-11 items-center gap-1.5 rounded-pill px-3.5 text-body-strong md:min-h-10 md:text-caption ${
        accent ? 'bg-brand-soft text-brand-strong' : 'border border-line bg-surface-raised text-ink'
      }`}
    >
      {children}
      <ChevronDown
        aria-hidden="true"
        size={16}
        strokeWidth={2}
        className={accent ? '' : 'text-ink-muted'}
      />
    </button>
  )
}

function Chips({
  purpose,
  grade,
  slides,
  language,
  open,
}: {
  purpose: Purpose
  grade: number | null
  slides: string
  language: DeckLanguage
  open: (sheet: SheetName) => void
}) {
  const t = useT()
  return (
    <>
      <Chip accent onClick={() => open('purpose')}>
        {t(`purpose.${purpose}`)}
      </Chip>
      {GRADED.has(purpose) && (
        <Chip onClick={() => open('grade')}>
          {grade ? t('create.grade', { grade }) : t('create.gradePick')}
        </Chip>
      )}
      <Chip onClick={() => open('slides')}>{slides}</Chip>
      <Chip onClick={() => open('language')}>{t(`deckLang.${language}`)}</Chip>
    </>
  )
}

/** W_Mavzu: tekshirilmoqda / rad etildi / qisqartirildi. */
function TopicNote({
  verdict,
  checking,
}: {
  verdict: (TopicVerdict & { text: string }) | undefined
  checking: boolean
}) {
  const t = useT()
  if (checking) {
    return (
      <p role="status" className="-mt-2 px-1 text-caption text-ink-muted">
        {t('create.checking')}
      </p>
    )
  }
  if (verdict?.outcome === 'refused') {
    return (
      <div role="alert" className="-mt-2 flex flex-col gap-0.5 px-1">
        <p className="text-body-strong text-danger">{t('create.topicRefused')}</p>
        <p className="text-caption text-ink-muted">{t('create.topicRefusedHelp')}</p>
      </div>
    )
  }
  if (verdict?.outcome === 'trimmed') {
    return (
      <div role="status" className="-mt-2 flex flex-col gap-1 rounded-md bg-brand-soft px-4 py-3">
        <p className="text-caption text-brand-strong">{t('create.topicTrimmed')}</p>
        <p className="text-body-strong text-ink">{verdict.topic}</p>
        <p className="text-caption text-ink-muted">{t('create.topicTrimmedHelp')}</p>
      </div>
    )
  }
  return null
}
