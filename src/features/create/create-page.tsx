import { Sparkle } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ApiError, errorMessage } from '@/api/errors'
import type {
  DeckLanguage,
  Density,
  Purpose,
  TopicVerdict,
  WebDeckOrder,
  WebMe,
  WebPricing,
} from '@/api/types'
import { PageSkeleton } from '@/components/page-skeleton'
import { useHidePhoneNav } from '@/components/phone-nav'
import { TemplateGallery } from '@/components/template-gallery'
import { TitleEmptySheet } from '@/components/title-empty-sheet'
import { TitleSheet } from '@/components/title-sheet'
import { Button } from '@/components/ui/button'
import { Sheet } from '@/components/ui/sheet'
import { useLanguage, useT } from '@/i18n'
import { usePricing, usePurposes } from '@/lib/catalog'
import { formatSom } from '@/lib/format'
import { slidesLabel } from '@/lib/labels'
import { isTitleEmpty, useMe } from '@/lib/me'
import { BusySheet, SubscribeSheet } from './create-sheets'
import {
  AnswerPills,
  DraftBanner,
  GradeStep,
  NextButton,
  PurposeStep,
  SizeStep,
  StepHeading,
  TopicCard,
  TopicNote,
  WizardHeader,
} from './create-steps'
import { PriceList, SummaryCard } from './create-summary'
import { clearDraft, loadDraft, saveDraft, type CreateDraft } from './draft'
import { isAcceptedFile, problemOf, type Source, type SourceProblem } from './source'
import { FileInput, NoFileHelp, SourceDrop, SourceRow } from './source-field'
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

/** `/` — Main (kompyuter), N_Yaratish / N_Himoya (telefon): savollar ustasi va uning oynalari. */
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
  return <CreateWizard me={me.data} purposes={purposes.data} pricing={pricing.data} />
}

type StepKey = 'purpose' | 'topic' | 'grade' | 'size' | 'summary'
type SheetName = 'titleEmpty' | 'title' | 'subscribe' | 'busy' | 'fast'

/** Janrga qarab savollar: sinf faqat maktab darsi / ochiq darsda. */
function stepsFor(purpose: Purpose | null): StepKey[] {
  return [
    'purpose',
    'topic',
    ...(purpose && GRADED.has(purpose) ? (['grade'] as const) : []),
    'size',
    'summary',
  ]
}

/** Interfeys tilidan taqdimot tili uchun boshlangʻich qiymat. */
const DECK_LANGUAGE_OF = { uz: 'uz', uz_cyrl: 'uz_cyrl', ru: 'ru' } as const

function CreateWizard({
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

  const [step, setStep] = useState<StepKey>('purpose')
  const [purpose, setPurpose] = useState<Purpose | null>(null)
  const [topic, setTopic] = useState('')
  const [source, setSource] = useState<Source | null>(null)
  const [pending, setPending] = useState<string | null>(null)
  const [problem, setProblem] = useState<SourceProblem | null>(null)
  const [grade, setGrade] = useState<number | null>(null)
  const [slideCount, setSlideCount] = useState<number | null>(null)
  const [language, setLanguage] = useState<DeckLanguage>(DECK_LANGUAGE_OF[interfaceLanguage])
  const [density, setDensity] = useState<Density | null>(null)
  const [aiImages, setAiImages] = useState(false)
  const [sheet, setSheet] = useState<SheetName | null>(null)
  const [subscribeMissing, setSubscribeMissing] = useState(false)
  // «Fayl yoʻqmi?» — himoya/hisobot faylsiz boʻlmaydi (`needs_document`): janr tanloviga qaytamiz.
  const [noFile, setNoFile] = useState(false)
  // Ochilganda saqlangan qoralama — taklif qilinadi; javob berilguncha ustiga yozilmaydi.
  const [draftOffer, setDraftOffer] = useState(() => loadDraft(me.id))

  const upload = useUploadSource()
  const check = useCheckTopic()
  const create = useCreateDeck()

  // Mavzu tekshiruvi natijalari matn boʻyicha: bir matn bir marta soʻraladi.
  const verdicts = useRef(new Map<string, TopicVerdict>())
  const refusedOnce = useRef<string | null>(null)
  // "Rejasiz, darhol dizaynga": tanlangan dizayn bilan `fast` buyurtma (titul/obuna oynalaridan keyin ham).
  const fastChoice = useRef<{ fast: true; template: string | null } | null>(null)
  const [fastTemplate, setFastTemplate] = useState<string | null>(null)
  const [shown, setShown] = useState<TopicVerdict & { text: string }>()

  const keys = stepsFor(purpose)
  const index = Math.max(keys.indexOf(step), 0)
  const current = keys[index] ?? 'purpose'
  const questions = keys.length - 1

  const fromDocument = purpose !== null && FROM_DOCUMENT.has(purpose)
  const aiOnSale = pricing.ai_images_price > 0
  const typed = topic.trim()
  const topicReady = typed.length >= TOPIC_MIN && (!fromDocument || Boolean(source))
  const choice = slideCount === null ? null : choiceFor(pricing, slideCount)
  const verdict = shown?.text === typed ? shown : undefined
  const finalTopic =
    verdict && verdict.outcome !== 'failed' && verdict.outcome !== 'refused' && verdict.topic.trim()
      ? verdict.topic.trim()
      : typed

  const answered: Record<StepKey, boolean> = {
    purpose: purpose !== null,
    topic: topicReady,
    grade: grade !== null,
    size: choice !== null,
    summary: false,
  }

  useHidePhoneNav(current !== 'purpose')

  // Har javob qoralamaga; taklif qilingan qoralama hal boʻlguncha emas.
  useEffect(() => {
    if (draftOffer) return
    saveDraft(me.id, {
      purpose,
      topic,
      grade,
      slideCount,
      language,
      density,
      aiImages,
    })
  }, [draftOffer, me.id, purpose, topic, grade, slideCount, language, density, aiImages])

  // Savol almashganda fokus sarlavhaga (ekran oʻquvchi va klaviatura uchun);
  // mavzu savolida — darhol yozish uchun matn maydoniga.
  const heading = useRef<HTMLHeadingElement>(null)
  const wizard = useRef<HTMLDivElement>(null)
  const firstRender = useRef(true)
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false
      return
    }
    const field = wizard.current?.querySelector<HTMLElement>('textarea[name=topic]')
    const target = current === 'topic' && field ? field : heading.current
    target?.focus()
  }, [current])

  /** Joriy savoldan keyingi javobsiz savolga; hammasi javobli boʻlsa — xulosaga. */
  const advance = (from: StepKey, purposeNow: Purpose | null = purpose) => {
    const list = stepsFor(purposeNow)
    const rest = list.slice(list.indexOf(from) + 1)
    const done = { ...answered }
    if (purposeNow !== purpose) {
      done.topic =
        typed.length >= TOPIC_MIN &&
        (!(purposeNow !== null && FROM_DOCUMENT.has(purposeNow)) || Boolean(source))
    }
    setStep(rest.find((key) => key !== 'summary' && !done[key]) ?? 'summary')
  }

  const goBack = () => setStep(keys[Math.max(index - 1, 0)] ?? 'purpose')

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

  const writeTopicInstead = () => {
    removeSource()
    setPurpose(null)
    setNoFile(true)
    setStep('purpose')
  }

  /** `POST /topics/check`; tekshiruv ishlamasa — matn yozilganidek (`failed`). */
  const verdictFor = async (text: string): Promise<TopicVerdict> => {
    const known = verdicts.current.get(text)
    if (known) {
      setShown({ ...known, text })
      return known
    }
    const result = await check
      .mutateAsync(text)
      .catch((): TopicVerdict => ({ topic: text, outcome: 'failed' }))
    verdicts.current.set(text, result)
    setShown({ ...result, text })
    return result
  }

  /** Mavzu savolidan chiqish: tekshiruv; rad etilsa bir marta toʻxtaydi (W_Mavzu). */
  const leaveTopic = async () => {
    if (!topicReady) return
    // Fayldan olingan sarlavha tekshirilmaydi — u mavzu emas, ish nomi.
    if (typed !== source?.title) {
      const result = await verdictFor(typed)
      if (result.outcome === 'refused' && refusedOnce.current !== typed) {
        refusedOnce.current = typed
        return
      }
    }
    advance('topic')
  }

  const submit = async ({ skipTitle = false } = {}) => {
    if (!purpose || !topicReady || !choice) return
    let topicToSend = finalTopic
    if (typed !== source?.title) {
      const result = await verdictFor(typed)
      if (result.outcome === 'refused') {
        if (refusedOnce.current !== typed) {
          refusedOnce.current = typed
          setStep('topic')
          return
        }
        topicToSend = typed
      } else if (result.outcome !== 'failed' && result.topic.trim()) {
        topicToSend = result.topic.trim()
      }
    }
    if (!skipTitle && DEFENCES.has(purpose) && isTitleEmpty(me)) {
      setSheet('titleEmpty')
      return
    }
    const order: WebDeckOrder = {
      topic: topicToSend.slice(0, TOPIC_MAX),
      purpose,
      grade: GRADED.has(purpose) ? grade : null,
      language,
      slide_count: choice.count,
      source_id: source?.id ?? null,
      ...fastChoice.current,
    }
    if (density) order.density = density
    if (aiOnSale && aiImages) order.ai_images = true
    create.mutate(order, {
      onSuccess: (deck) => {
        clearDraft(me.id)
        navigate(`/taqdimot/${deck.id}`, {
          state: {
            fast: Boolean(fastChoice.current),
            density,
            aiImages: aiOnSale && aiImages,
            // Titul boʻsh oynasi shu yerda koʻrsatilgan boʻlsa, dizayn ekranida qayta soʻralmaydi.
            titleAsked: skipTitle,
          },
        })
      },
      onError: (error) => {
        if (!(error instanceof ApiError)) return
        if (error.refusal === 'not_subscribed') {
          setSubscribeMissing(sheet === 'subscribe')
          setSheet('subscribe')
        } else if (error.refusal === 'busy') {
          setSheet('busy')
        }
      },
    })
  }

  const sheetError =
    create.error instanceof ApiError &&
    (create.error.refusal === 'not_subscribed' || create.error.refusal === 'busy')
  const busy = create.isPending || check.isPending || upload.isPending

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

  const answerOf: Record<Exclude<StepKey, 'summary'>, string> = {
    purpose: purpose ? t(`purpose.${purpose}`) : '',
    topic: fromDocument ? (source?.name ?? '') : finalTopic,
    grade: grade ? t('create.grade', { grade }) : '',
    size: choice ? slidesLabel(choice, t) : '',
  }
  const questionOf: Record<Exclude<StepKey, 'summary'>, string> = {
    purpose: t('create.answerPurpose'),
    topic: fromDocument ? t('create.answerFile') : t('create.answerTopic'),
    grade: t('create.answerGrade'),
    size: t('create.answerSize'),
  }
  const asked = keys.filter((key): key is Exclude<StepKey, 'summary'> => key !== 'summary')
  const pills = asked
    .slice(0, index)
    .filter((key) => answerOf[key])
    .map((key) => ({ label: answerOf[key], go: () => setStep(key) }))

  const resume = (draft: CreateDraft) => {
    setDraftOffer(null)
    setPurpose(draft.purpose)
    setTopic(draft.topic)
    setGrade(draft.grade)
    setSlideCount(draft.slideCount)
    if (draft.language) setLanguage(draft.language)
    setDensity(draft.density)
    setAiImages(draft.aiImages)
    const list = stepsFor(draft.purpose)
    const done: Record<StepKey, boolean> = {
      purpose: draft.purpose !== null,
      topic:
        draft.topic.trim().length >= TOPIC_MIN &&
        !(draft.purpose && FROM_DOCUMENT.has(draft.purpose)),
      grade: draft.grade !== null,
      size: draft.slideCount !== null,
      summary: false,
    }
    setStep(list.find((key) => !done[key]) ?? 'summary')
  }

  const draftSummary = (draft: CreateDraft) => {
    const list = stepsFor(draft.purpose).filter((key) => key !== 'summary')
    const count = [
      draft.purpose !== null,
      draft.topic.trim().length >= TOPIC_MIN,
      ...(list.includes('grade') ? [draft.grade !== null] : []),
      draft.slideCount !== null,
    ].filter(Boolean).length
    const label = draft.topic.trim() || (draft.purpose ? t(`purpose.${draft.purpose}`) : '')
    return t('create.draftAnswered', { label, n: count, total: list.length })
  }

  const label =
    current === 'summary'
      ? t('create.review')
      : t('create.question', { n: index + 1, total: questions })
  const progress = current === 'summary' ? 100 : Math.max(8, Math.round((index / questions) * 100))

  return (
    <div
      ref={wizard}
      className={`mx-auto flex w-full max-w-190 flex-col gap-4 md:mt-[4vh] md:gap-6 ${
        current === 'summary' ? 'pb-44 md:pb-0' : ''
      }`}
    >
      <FileInput ref={fileInput} onFile={onFile} />

      <WizardHeader onBack={index > 0 ? goBack : null} label={label} progress={progress} />

      {current !== 'summary' && <AnswerPills answers={pills} />}

      {current === 'purpose' && draftOffer && (
        <DraftBanner
          summary={draftSummary(draftOffer)}
          onResume={() => resume(draftOffer)}
          onDismiss={() => {
            clearDraft(me.id)
            setDraftOffer(null)
          }}
        />
      )}

      {current === 'purpose' && (
        <>
          <StepHeading
            ref={heading}
            title={t('create.purposeTitle')}
            lead={
              noFile
                ? t('create.noFileLead')
                : // Talaba janrlarida doim 3 ta savol; maktab darsida sinf savoli qoʻshiladi.
                  t(me.role === 'oqituvchi' ? 'create.purposeLead' : 'create.purposeLeadThree')
            }
          />
          <PurposeStep
            purposes={purposes}
            role={me.role}
            value={purpose}
            onPick={(key) => {
              setDraftOffer(null)
              setNoFile(false)
              setPurpose(key)
              advance('purpose', key)
            }}
          />
        </>
      )}

      {current === 'topic' && !fromDocument && (
        <>
          <StepHeading
            ref={heading}
            title={me.role === 'oqituvchi' ? t('create.headingLesson') : t('create.headingTopic')}
          />
          <TopicCard
            topic={topic}
            onTopic={setTopic}
            refused={verdict?.outcome === 'refused'}
            fileRow={fileRow}
            onAddFile={openFile}
            next={<NextButton disabled={!topicReady || busy} onClick={() => void leaveTopic()} />}
          />
          <TopicNote verdict={verdict} checking={check.isPending} />
          <NextButton phone disabled={!topicReady || busy} onClick={() => void leaveTopic()} />
        </>
      )}

      {current === 'topic' && fromDocument && (
        <>
          <StepHeading
            ref={heading}
            title={t('create.headingWork')}
            lead={problem && !source ? t('create.fileHint') : t('create.workLead')}
          />
          {source ? (
            <div className="flex flex-col gap-3 rounded-lg border-2 border-brand bg-surface-raised p-3 md:p-5">
              {fileRow}
              <label className="flex flex-col gap-1 px-1">
                <span className="text-caption text-ink-muted">{t('create.topicFromFile')}</span>
                <input
                  type="text"
                  name="topic"
                  maxLength={TOPIC_MAX}
                  value={topic}
                  onChange={(event) => setTopic(event.target.value)}
                  className="min-h-11 border-b border-line bg-transparent text-body text-ink focus-visible:border-brand md:text-h3 md:font-normal"
                />
              </label>
              <span className="hidden self-end md:block">
                <NextButton disabled={!topicReady || busy} onClick={() => void leaveTopic()} />
              </span>
            </div>
          ) : (
            <>
              {fileRow ?? <SourceDrop onPick={openFile} />}
              {!pending && <NoFileHelp telegram={Boolean(problem)} onWrite={writeTopicInstead} />}
            </>
          )}
          <NextButton phone disabled={!topicReady || busy} onClick={() => void leaveTopic()} />
        </>
      )}

      {current === 'grade' && (
        <>
          <StepHeading ref={heading} title={t('create.gradeTitle')} lead={t('create.gradeLead')} />
          <GradeStep
            value={grade}
            onPick={(value) => {
              setGrade(value)
              advance('grade')
            }}
          />
        </>
      )}

      {current === 'size' && (
        <>
          <StepHeading ref={heading} title={t('create.sizeTitle')} lead={t('create.sizeLead')} />
          <SizeStep
            pricing={pricing}
            value={choice}
            onPick={(count, next) => {
              setSlideCount(choiceFor(pricing, count).count)
              if (next) advance('size')
            }}
            onNext={() => advance('size')}
          />
        </>
      )}

      {current === 'summary' && choice && purpose && (
        <>
          <StepHeading
            ref={heading}
            title={t('create.summaryTitle')}
            lead={t('create.summaryLead')}
          />
          <SummaryCard
            answers={asked.map((key) => ({
              question: questionOf[key],
              answer: answerOf[key] || '—',
              edit: () => setStep(key),
            }))}
            me={me}
            pricing={pricing}
            language={language}
            onLanguage={setLanguage}
            density={density}
            onDensity={setDensity}
            aiImages={aiImages}
            onAiImages={setAiImages}
            onEditTitle={() => setSheet('title')}
          />
          {verdict?.outcome === 'trimmed' && <TopicNote verdict={verdict} checking={false} />}
          <PriceList
            sizeLabel={slidesLabel(choice, t)}
            sizePrice={choice.price}
            aiPrice={aiOnSale && aiImages ? pricing.ai_images_price : null}
          />
          <p className="-mt-1 px-1 text-caption text-ink-muted">
            {t('deck.payNote', { balance: formatSom(me.balance + me.cashback, t) })}
          </p>

          <div className="fixed inset-x-0 bottom-0 z-10 flex flex-col gap-2 border-t border-line bg-surface-raised px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] md:static md:flex-row md:flex-wrap md:items-center md:gap-4 md:border-0 md:bg-transparent md:p-0">
            {/* Telefonda narx roʻyxati panel ostida qoladi — jami summa tugma ustida koʻrinsin. */}
            <p className="flex justify-between gap-2 px-1 text-caption text-ink-muted md:hidden">
              <span>{slidesLabel(choice, t)}</span>
              <span className="shrink-0 font-bold text-ink">
                {t('create.total')}{' '}
                {formatSom(choice.price + (aiOnSale && aiImages ? pricing.ai_images_price : 0), t)}
              </span>
            </p>
            {create.isError && !sheetError && (
              <div
                role="alert"
                className="flex w-full flex-wrap items-center gap-x-3 text-body text-danger"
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
            <Button
              disabled={busy}
              onClick={() => {
                fastChoice.current = null
                void submit()
              }}
              className="min-h-14 px-6.5 md:min-h-13"
            >
              <Sparkle aria-hidden="true" size={18} fill="currentColor" strokeWidth={0} />
              {t('create.submit')}
            </Button>
            <button
              type="button"
              disabled={busy}
              onClick={() => setSheet('fast')}
              className="min-h-11 px-2 text-body-strong text-brand-strong disabled:text-ink-muted"
            >
              {t('create.fast')}
            </button>
          </div>
        </>
      )}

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
        onSaved={() => setSheet(null)}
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
            {t('deck.make')}
            {choice &&
              ` · ${formatSom(choice.price + (aiOnSale && aiImages ? pricing.ai_images_price : 0), t)}`}
          </Button>
        }
      >
        <div className="px-2">
          {purpose && (
            <TemplateGallery
              purpose={purpose}
              value={fastTemplate}
              onPick={setFastTemplate}
              preview={false}
            />
          )}
        </div>
      </Sheet>
    </div>
  )
}
