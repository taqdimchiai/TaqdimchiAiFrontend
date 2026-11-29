import { ArrowLeft, ChevronRight, CircleAlert, X } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useBlocker, useNavigate, useParams } from 'react-router-dom'
import { ApiError, errorMessage } from '@/api/errors'
import type { DeckTextView, EditablePicture, EditableText } from '@/api/types'
import { PageSkeleton } from '@/components/page-skeleton'
import { TitleFields } from '@/components/title-fields'
import { Button } from '@/components/ui/button'
import { Sheet } from '@/components/ui/sheet'
import { DeckMissing } from '@/features/library/library-deck-page'
import { useOpenVariant } from '@/features/library/use-deck-actions'
import { useT } from '@/i18n'
import { valuesOf } from '@/lib/me'
import {
  buildEdit,
  changeCount,
  slideChanged,
  slideIndexOf,
  splitSlide,
  titleFieldsOf,
  type EditDraft,
} from './edit-state'
import { clearEditDraft, loadEditDraft, saveEditDraft } from './edit-draft'
import { PictureFrame, PictureSheet } from './picture-sheet'
import { useDeckText, useSaveText } from './use-edit'

/** `/taqdimotlar/:id/tahrir` — Tahrir / N_Tahrir, rasm — W_Rasm. */
export function EditPage() {
  const { id = '' } = useParams()
  const t = useT()
  const query = useDeckText(id)

  if (query.isPending) return <PageSkeleton label={t('screen.edit')} />
  if (query.isError) {
    return <DeckMissing error={query.error} onRetry={() => void query.refetch()} />
  }
  return <Editor deckId={id} view={query.data} />
}

function Editor({ deckId, view }: { deckId: string; view: DeckTextView }) {
  const t = useT()
  const save = useSaveText(deckId)
  const openVariant = useOpenVariant()
  const initialTitle = useMemo(() => valuesOf(view.profile), [view.profile])
  const navigate = useNavigate()
  const [draft, setDraft] = useState<EditDraft>(
    () =>
      loadEditDraft(deckId, view, initialTitle) ?? { texts: {}, pictures: {}, title: initialTitle },
  )
  const [current, setCurrent] = useState(0)
  // Backend rad etgan joy (`detail.path`) — oʻsha maydon tahrirlanguncha belgilanadi.
  const [rejected, setRejected] = useState<string | null>(null)
  const [same, setSame] = useState(false)
  const [picking, setPicking] = useState<EditablePicture | null>(null)

  const slides = view.slides
  const pictures = view.pictures ?? []
  const count = changeCount(view, draft, initialTitle)
  const rejectedSlide = rejected === null ? null : slideIndexOf(rejected)
  const slide = slides[current]
  const back = `/taqdimotlar/${deckId}`

  // Qoralama har oʻzgarishda yoziladi; oʻzgarish qolmasa — oʻchadi.
  useEffect(() => {
    if (count > 0) saveEditDraft(deckId, draft)
    else clearEditDraft(deckId)
  }, [deckId, draft, count])

  // Saqlanmagan oʻzgarish bilan chiqish — «Oʻzgarishlar saqlansinmi?». Saqlangach yangi
  // taqdimotga oʻtish ushlanmaydi.
  const saved = useRef(false)
  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) =>
      count > 0 && !saved.current && currentLocation.pathname !== nextLocation.pathname,
  )

  const touch = (path: string) => {
    setSame(false)
    if (path === rejected) setRejected(null)
  }
  const setText = (path: string, value: string) => {
    touch(path)
    setDraft((d) => ({ ...d, texts: { ...d.texts, [path]: value } }))
  }
  const valueOf = (text: EditableText) => draft.texts[text.path] ?? text.value
  /** Navigatsiya va koʻrinish uchun: muqovada — mavzu, boshqasida — sarlavha. */
  const headingOf = (index: number) => {
    if (index === 0) return valueOf(view.topic)
    const heading = splitSlide(slides[index]?.texts ?? []).title
    return heading ? valueOf(heading) : ''
  }

  const submit = () => {
    setSame(false)
    setRejected(null)
    save.mutate(buildEdit(view, draft), {
      onSuccess: (queued) => {
        if (!queued.deck_id) {
          setSame(true)
          return
        }
        saved.current = true
        clearEditDraft(deckId)
        openVariant(queued)
      },
      onError: (error) => {
        const path = error instanceof ApiError ? error.path : null
        if (path === null) return
        setRejected(path)
        const index = slideIndexOf(path)
        if (index !== null) setCurrent(index)
      },
    })
  }

  // «3 ta oʻzgarish · qoralama saqlandi» — qoralama har oʻzgarishda yoziladi.
  const changes = [t('edit.changes', { n: count }), count > 0 ? t('edit.draftSaved') : null]
    .filter(Boolean)
    .join(' · ')
  const canSave = count > 0 && !save.isPending && rejected === null
  // Yoʻl bilan rad javobi maydonning oʻzida koʻrinadi; qolgani — tugma ustida.
  const generalError = save.isError && rejected === null ? errorMessage(save.error, t) : null

  return (
    <div className="mx-auto flex w-full max-w-360 flex-col gap-4 pb-48 md:gap-6 md:pb-0">
      <header className="flex flex-wrap items-center justify-between gap-3 md:border-b md:border-line md:pb-5">
        <div className="flex min-w-0 flex-1 items-center gap-1 md:gap-4">
          <button
            type="button"
            onClick={() => void navigate(back)}
            aria-label={t('action.close')}
            className="flex size-12 shrink-0 items-center justify-center rounded-pill text-ink hover:bg-surface-sunken md:size-11 md:rounded-md md:border md:border-line"
          >
            <X aria-hidden="true" size={22} strokeWidth={2} className="md:hidden" />
            <ArrowLeft aria-hidden="true" size={20} strokeWidth={1.75} className="max-md:hidden" />
          </button>
          <div className="flex min-w-0 flex-col">
            <h1 className="text-h3 md:text-caption md:text-ink-muted">
              {t('screen.edit')}
              <span className="max-md:hidden"> · {t('library.free')}</span>
            </h1>
            <p className="truncate text-h3 max-md:hidden">{view.topic.value}</p>
            <p className="text-caption text-ink-muted md:hidden">
              {t('edit.freeLabel')} · {changes}
            </p>
          </div>
        </div>

        {/* Telefonda pastda qotgan panel, kompyuterda sarlavha oʻngida — bitta primary tugma. */}
        <div className="fixed inset-x-0 bottom-above-nav z-10 flex flex-col gap-1.5 border-t border-line bg-surface-raised px-4 pt-3 pb-3 md:static md:flex-row md:items-center md:gap-2 md:border-0 md:bg-transparent md:p-0">
          <span className="text-caption text-ink-muted max-md:hidden">{changes}</span>
          <Link
            to={back}
            className="inline-flex min-h-11 items-center rounded-md border border-line bg-surface-raised px-4 text-body-strong text-ink hover:bg-surface-sunken max-md:hidden"
          >
            {t('edit.cancel')}
          </Link>
          <Button className="min-h-13 md:min-h-11" disabled={!canSave} onClick={submit}>
            {t('edit.save')}
          </Button>
          {rejectedSlide !== null && (
            <p role="alert" className="text-center text-caption text-danger md:hidden">
              {t('edit.fixSlide', { n: rejectedSlide + 1 })}
            </p>
          )}
          {generalError && (
            <p role="alert" className="text-center text-caption text-danger">
              {generalError}
            </p>
          )}
          {same && (
            <p role="status" className="text-center text-caption text-ink-muted">
              {t('edit.same')}
            </p>
          )}
        </div>
      </header>

      <div className="flex flex-col gap-4 md:grid md:grid-cols-[200px_minmax(0,1fr)] md:items-start md:gap-6 xl:grid-cols-[200px_minmax(0,1fr)_320px]">
        <nav aria-label={t('edit.slidesNav')} className="flex flex-col gap-1.5">
          <span className="px-2 text-caption text-ink-muted max-md:hidden">
            {t('edit.slidesCount', { n: slides.length })}
          </span>
          <ul className="-mx-4 flex gap-2 overflow-x-auto px-4 pt-1 pb-1 md:mx-0 md:flex-col md:gap-1 md:overflow-visible md:p-0">
            {slides.map((s, index) => {
              const on = index === current
              const edited = slideChanged(index, view, draft, initialTitle)
              const title = headingOf(index)
              return (
                <li key={s.number} className="shrink-0">
                  <button
                    type="button"
                    aria-current={on ? 'true' : undefined}
                    onClick={() => setCurrent(index)}
                    className={`relative flex items-center gap-2 rounded-md border text-left text-body-strong max-md:size-11 max-md:justify-center md:min-h-11 md:w-full md:border-transparent md:px-3 ${
                      on
                        ? 'border-brand bg-brand text-on-brand md:bg-brand-soft md:text-brand-strong'
                        : edited
                          ? 'border-brand bg-brand-soft text-brand-strong md:bg-transparent'
                          : 'border-line bg-surface-raised text-ink hover:bg-surface-sunken md:bg-transparent'
                    }`}
                  >
                    <span className="md:w-6 md:shrink-0 md:text-caption md:text-ink-muted">
                      {s.number}
                    </span>
                    <span className="truncate text-body max-md:sr-only">
                      {title || t('edit.slideN', { n: s.number })}
                    </span>
                    {rejectedSlide === index && (
                      <span
                        aria-hidden="true"
                        className="absolute -top-1 -right-1 size-3 rounded-pill border-2 border-surface bg-danger md:static md:ml-auto md:shrink-0 md:border-0"
                      />
                    )}
                  </button>
                </li>
              )
            })}
          </ul>
        </nav>

        {slide && (
          <section
            aria-labelledby="edit-slide"
            className="flex flex-col gap-4 md:gap-5 md:rounded-lg md:border md:border-line md:bg-surface-raised md:p-6"
          >
            <div className="flex items-center justify-between gap-3 px-1 md:px-0">
              <h2 id="edit-slide" className="text-caption text-ink-muted md:text-h3 md:text-ink">
                <span className="md:hidden">
                  {t('edit.slideOf', { n: slide.number, total: slides.length })}
                </span>
                <span className="max-md:hidden">{t('edit.slideN', { n: slide.number })}</span>
              </h2>
              {slideChanged(current, view, draft, initialTitle) && (
                <span className="rounded-pill bg-brand-soft px-3 py-0.5 text-caption text-brand-strong">
                  {t('edit.changed')}
                </span>
              )}
            </div>

            <SlideFields
              index={current}
              view={view}
              draft={draft}
              rejected={rejected}
              valueOf={valueOf}
              onText={setText}
              onTitle={(field, value) => {
                setSame(false)
                setDraft((d) => ({ ...d, title: { ...d.title, [field]: value } }))
              }}
            />

            {pictures
              .filter((picture) => picture.slide === slide.number)
              .map((picture) => (
                <PictureRow
                  key={picture.path}
                  picture={draft.pictures[picture.path] ?? picture}
                  chosen={picture.path in draft.pictures}
                  invalid={rejected === picture.path}
                  onOpen={() => setPicking(picture)}
                />
              ))}
          </section>
        )}

        {slide && (
          <Preview
            title={headingOf(current)}
            lines={splitSlide(slide.texts).lines.map((line) => ({
              path: line.path,
              length: valueOf(line).length,
            }))}
            rejected={rejected}
            picture={(() => {
              const first = pictures.find((picture) => picture.slide === slide.number)
              return first ? (draft.pictures[first.path] ?? first) : null
            })()}
          />
        )}
      </div>

      <Sheet
        open={blocker.state === 'blocked'}
        onClose={() => blocker.reset?.()}
        title={t('edit.leaveTitle')}
        footer={
          <div className="flex flex-col gap-2">
            <Button
              className="min-h-13"
              disabled={!canSave}
              onClick={() => {
                blocker.reset?.()
                submit()
              }}
            >
              {t('edit.save')}
            </Button>
            <Button variant="secondary" className="min-h-13" onClick={() => blocker.proceed?.()}>
              {t('edit.leaveLater')}
            </Button>
            <Button variant="ghost" className="min-h-12" onClick={() => blocker.reset?.()}>
              {t('edit.leaveBack')}
            </Button>
          </div>
        }
      >
        <p className="px-3 text-body text-ink-muted">{t('edit.leaveText', { n: count })}</p>
      </Sheet>

      <PictureSheet
        deckId={deckId}
        picture={picking}
        slideTitle={
          picking ? headingOf(slides.findIndex((s) => s.number === picking.slide)) : undefined
        }
        chosen={picking ? draft.pictures[picking.path] : undefined}
        open={picking !== null}
        onClose={() => setPicking(null)}
        onApply={(picture) => {
          if (!picking) return
          const path = picking.path
          touch(path)
          setDraft((d) => ({ ...d, pictures: { ...d.pictures, [path]: picture } }))
          setPicking(null)
        }}
      />
    </div>
  )
}

/** Bitta slaydning maydonlari: 1-slaydda mavzu va titul varagʻi, keyin sarlavha va qatorlar. */
function SlideFields({
  index,
  view,
  draft,
  rejected,
  valueOf,
  onText,
  onTitle,
}: {
  index: number
  view: DeckTextView
  draft: EditDraft
  rejected: string | null
  valueOf: (text: EditableText) => string
  onText: (path: string, value: string) => void
  onTitle: Parameters<typeof TitleFields>[0]['onChange']
}) {
  const t = useT()
  const slide = view.slides[index]
  if (!slide) return null
  const { title, lines } = splitSlide(slide.texts)
  const fields = index === 0 ? titleFieldsOf(view) : []
  const cover = index === 0
  const empty = !cover && !title && lines.length === 0

  return (
    <>
      {cover && (
        <TextField
          label={t('edit.topic')}
          text={view.topic}
          value={valueOf(view.topic)}
          invalid={rejected === view.topic.path}
          onChange={onText}
          strong
        />
      )}
      {title && (
        <TextField
          label={t('edit.heading')}
          text={title}
          value={valueOf(title)}
          invalid={rejected === title.path}
          onChange={onText}
          strong
        />
      )}
      {lines.length > 0 && (
        <fieldset className="m-0 flex min-w-0 flex-col gap-2 border-0 p-0">
          <legend className="mb-2 px-1 text-caption text-ink-muted md:px-0">
            {t('edit.lines')}
          </legend>
          {lines.map((line, n) => (
            <TextField
              key={line.path}
              label={t('edit.lineN', { n: n + 1 })}
              hiddenLabel
              text={line}
              value={valueOf(line)}
              invalid={rejected === line.path}
              onChange={onText}
            />
          ))}
        </fieldset>
      )}
      {fields.length > 0 && (
        <div className="flex flex-col gap-2">
          <div className="flex flex-col gap-0.5 px-1 md:px-0">
            <h3 className="text-caption text-ink-muted">{t('edit.titlePage')}</h3>
            <p className="text-caption text-ink-muted">{t('edit.titlePageNote')}</p>
          </div>
          <TitleFields fields={fields} values={draft.title} onChange={onTitle} />
        </div>
      )}
      {empty && <p className="px-1 text-body text-ink-muted md:px-0">{t('edit.nothing')}</p>}
    </>
  )
}

function TextField({
  label,
  hiddenLabel = false,
  text,
  value,
  invalid,
  onChange,
  strong = false,
}: {
  label: string
  hiddenLabel?: boolean
  text: EditableText
  value: string
  invalid: boolean
  onChange: (path: string, value: string) => void
  strong?: boolean
}) {
  const t = useT()
  const id = `field-${text.path}`
  const errorId = `${id}-error`
  return (
    <div className="flex flex-col gap-1.5">
      <label
        htmlFor={id}
        className={hiddenLabel ? 'sr-only' : 'px-1 text-caption text-ink-muted md:px-0'}
      >
        {label}
      </label>
      <textarea
        id={id}
        value={value}
        rows={text.multiline ? 3 : 1}
        aria-invalid={invalid || undefined}
        aria-describedby={invalid ? errorId : undefined}
        onChange={(event) => onChange(text.path, event.target.value)}
        className={`field-sizing-content min-h-12 resize-none rounded-md bg-surface-raised px-4 py-3 text-ink ${
          strong ? 'text-body-strong' : 'text-body'
        } ${invalid ? 'border-2 border-danger' : 'border border-line-strong'}`}
      />
      {invalid && (
        <span
          id={errorId}
          className="flex items-center gap-1.5 px-1 text-caption text-danger md:px-0"
        >
          <CircleAlert aria-hidden="true" size={16} strokeWidth={2} />
          {t('edit.tooLong')}
        </span>
      )}
    </div>
  )
}

/** N_Tahrir dagi "Rasm" qatori — W_Rasm oynasini ochadi. */
function PictureRow({
  picture,
  chosen,
  invalid,
  onOpen,
}: {
  picture: EditablePicture
  chosen: boolean
  invalid: boolean
  onOpen: () => void
}) {
  const t = useT()
  return (
    <div className="flex flex-col gap-1.5">
      <button
        type="button"
        onClick={onOpen}
        className={`flex min-h-16 items-center gap-3 rounded-md bg-surface-raised py-2 pr-3 pl-2 text-left text-ink hover:bg-surface-sunken ${
          invalid ? 'border-2 border-danger' : 'border border-line-strong'
        }`}
      >
        <PictureFrame picture={picture} alt="" className="h-12 w-16 shrink-0 rounded-sm" />
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="text-body-strong">{t('edit.picture')}</span>
          <span className={`text-caption ${chosen ? 'text-brand-strong' : 'text-ink-muted'}`}>
            {t(chosen ? 'edit.pictureChosen' : 'edit.pictureHint')}
          </span>
        </span>
        <ChevronRight aria-hidden="true" size={18} strokeWidth={2} className="text-ink-muted" />
      </button>
      {invalid && (
        <span role="alert" className="flex items-center gap-1.5 px-1 text-caption text-danger">
          <CircleAlert aria-hidden="true" size={16} strokeWidth={2} />
          {t('edit.pictureRejected')}
        </span>
      )}
    </div>
  )
}

/** Kompyuterdagi "taxminiy koʻrinish": sarlavha, qatorlar chiziq boʻlib, rasm. */
function Preview({
  title,
  lines,
  rejected,
  picture,
}: {
  title: string
  lines: { path: string; length: number }[]
  rejected: string | null
  picture: EditablePicture | null
}) {
  const t = useT()
  return (
    <section aria-label={t('edit.preview')} className="hidden flex-col gap-3 xl:flex">
      <span className="text-caption text-ink-muted">{t('edit.preview')}</span>
      <div
        aria-hidden="true"
        className="flex aspect-video flex-col gap-3 overflow-hidden rounded-lg border border-line bg-surface-raised p-5"
      >
        <span className="line-clamp-2 text-caption text-brand-strong">{title}</span>
        <div className="flex min-h-0 flex-1 gap-4">
          <div className="flex flex-1 flex-col gap-2">
            {lines.slice(0, 6).map((line) => (
              <span
                key={line.path}
                // Uzunlik — matn uzunligiga qarab; dinamik oʻlcham, token emas.
                style={{ width: `${Math.min(100, 30 + line.length / 2)}%` }}
                className={`h-1.5 rounded-pill ${line.path === rejected ? 'bg-danger opacity-50' : 'bg-line'}`}
              />
            ))}
          </div>
          {picture && <PictureFrame picture={picture} alt="" className="w-2/5 rounded-sm" />}
        </div>
      </div>
      <p className="text-caption text-ink-muted">{t('edit.note')}</p>
    </section>
  )
}
