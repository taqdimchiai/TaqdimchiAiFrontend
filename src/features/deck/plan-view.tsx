import { ArrowRight, ArrowUp, Plus, Trash2 } from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { errorMessage } from '@/api/errors'
import type { WebGeneration, WebPlanSlide } from '@/api/types'
import { ConfirmSheet } from '@/components/confirm-sheet'
import { useHidePhoneNav } from '@/components/phone-nav'
import { Button } from '@/components/ui/button'
import { useT } from '@/i18n'
import { purposeLabel, slidesLabel, stepText } from '@/lib/labels'
import { FlowHeader, Spark } from './deck-parts'
import { useCancel, useSavePlan } from './use-deck'

/** Backend chegaralari (`WebPlanSlide.title` 1..90, `WebPlanEdit.slides` 1..100). */
const MAX_TITLE = 90
const MAX_SLIDES = 100
const UNDO_MS = 5000

interface PlanRow {
  /** React kaliti — sarlavha va oʻrin oʻzgarsa ham oʻsha qator. */
  key: string
  /** `skeleton.slides` dagi oʻrni; qoʻshilgan slaydda `null`. */
  index: number | null
  title: string
  /** Muqova va yakuniy "rahmat" (`fixed_slides`) — kod chizadi, tahrirlanmaydi. */
  fixed: boolean
}

const rowsOf = (deck: WebGeneration): PlanRow[] => {
  const fixed = new Set(deck.fixed_slides ?? [])
  return (deck.skeleton?.slides ?? []).map((slide, index) => ({
    key: `s${index}`,
    index,
    title: slide.title,
    fixed: fixed.has(index),
  }))
}

/** Rejaga tegilmagan boʻlsa — `PUT plan` yuborilmaydi. */
const unchanged = (rows: readonly PlanRow[], deck: WebGeneration) => {
  const slides = deck.skeleton?.slides ?? []
  return (
    rows.length === slides.length &&
    rows.every((row, at) => row.index === at && row.title.trim() === slides[at]?.title)
  )
}

/**
 * Reja va N_Reja: yozilayotganda (`planning`) — jonli sarlavhalar, "Reja yozilmoqda…" (oʻchiq);
 * tayyor (`outline_ready`) — sarlavhani oʻzgartirish, yuqoriga koʻchirish, oʻchirish (5 s
 * "Bekor qilish" bilan) va "Slayd qoʻshish". Muqova va "rahmat" (`fixed_slides`) joyida qoladi.
 * "Dizayn tanlash" tahrirni `PUT /decks/{id}/plan` bilan saqlaydi — dizayn ekrani yangi narxni koʻradi.
 */
export function PlanView({
  deck,
  writing,
  onDesign,
}: {
  deck: WebGeneration
  writing: boolean
  onDesign: () => void
}) {
  const t = useT()
  const navigate = useNavigate()
  const cancel = useCancel(deck.id)
  const save = useSavePlan(deck.id)
  const [asking, setAsking] = useState(false)
  // Oqim ichida pastki menyu joy oladi, xolos: reja roʻyxatiga koʻproq ekran qolsin.
  useHidePhoneNav(true)

  return (
    <div className="mx-auto flex w-full max-w-270 flex-col gap-4 pb-40 md:gap-7 md:pb-0">
      <FlowHeader step={2} back={{ label: t('deck.back'), to: '/' }} />

      {writing ? (
        <PlanLayout
          deck={deck}
          status={
            <p
              role="status"
              className="inline-flex items-center gap-2 text-body-strong text-brand-strong"
            >
              <Spark />
              {stepText(deck.progress?.step, t)}…
            </p>
          }
          list={<WritingList titles={deck.progress?.titles ?? []} />}
          action={
            // Dizayndagidek: yozilayotganda tugma kulrang, oʻz matni bilan (xira emas).
            <Button variant="waiting" disabled className="min-h-14 md:min-h-13">
              {t('deck.planWriting')}
            </Button>
          }
          onCancel={() => setAsking(true)}
        />
      ) : (
        <PlanEditor
          deck={deck}
          saving={save.isPending}
          error={save.isError ? errorMessage(save.error, t) : null}
          onDesign={(slides) => {
            if (!slides) return onDesign()
            save.mutate(slides, { onSuccess: onDesign })
          }}
          onCancel={() => setAsking(true)}
        />
      )}

      <ConfirmSheet
        open={asking}
        onClose={() => setAsking(false)}
        title={t('deck.cancelTitle')}
        text={t('deck.cancelText')}
        confirm={t('deck.cancelConfirm')}
        pending={cancel.isPending}
        onConfirm={() =>
          cancel.mutate(undefined, {
            onSuccess: () => {
              setAsking(false)
              navigate('/')
            },
          })
        }
        error={
          cancel.isError ? (
            <p role="alert" className="text-caption text-danger">
              {errorMessage(cancel.error, t)}
            </p>
          ) : undefined
        }
      />
    </div>
  )
}

function PlanLayout({
  deck,
  status,
  list,
  action,
  onCancel,
}: {
  deck: WebGeneration
  status: ReactNode
  list: ReactNode
  action: ReactNode
  onCancel: () => void
}) {
  const t = useT()
  return (
    <div className="flex flex-col gap-6 md:flex-row md:items-start">
      <section aria-labelledby="plan-title" className="flex min-w-0 flex-1 flex-col gap-3 md:gap-4">
        <div className="flex flex-col gap-1.5 px-1 md:px-0">
          <h1 id="plan-title" className="text-h2 md:text-h1">
            <span className="md:hidden">{t('deck.planTitle')}</span>
            <span className="max-md:sr-only">{deck.topic}</span>
          </h1>
          {status}
        </div>
        {list}
      </section>

      <aside className="fixed inset-x-0 bottom-0 z-10 flex flex-col gap-1 border-t border-line bg-surface px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] md:static md:w-80 md:shrink-0 md:gap-3.5 md:rounded-lg md:border md:border-line md:bg-surface-raised md:p-6">
        <h2 className="hidden text-h3 md:block">{t('deck.planReadyTitle')}</h2>
        <p className="hidden text-body text-ink-muted md:block">{t('deck.planReadyText')}</p>
        {action}
        <Button variant="ghost" className="text-ink-muted" onClick={onCancel}>
          <span className="md:hidden">{t('deck.cancelNoCharge')}</span>
          <span className="max-md:hidden">{t('deck.cancelFree')}</span>
        </Button>
      </aside>
    </div>
  )
}

const listClass = 'overflow-hidden rounded-lg border border-line bg-surface-raised'
const rowClass =
  'flex min-h-13 items-center gap-1 border-t border-surface-sunken py-1 pr-1 pl-3 first:border-t-0 md:min-h-14 md:gap-2 md:py-1.5 md:pr-2 md:pl-4'
const numberClass =
  'w-5.5 shrink-0 text-right text-caption font-bold text-brand-strong md:w-7 md:text-body-strong md:font-bold'

function WritingList({ titles }: { titles: readonly string[] }) {
  return (
    <ol aria-busy="true" className={listClass}>
      {titles.map((title, index) => (
        <li key={`${index}-${title}`} className={rowClass}>
          <span className={numberClass}>{index + 1}</span>
          <span className="px-2 text-body">{title}</span>
        </li>
      ))}
      <li aria-hidden="true" className={rowClass}>
        <span className={numberClass} />
        <span className="mx-2 h-2.5 w-1/2 animate-pulse rounded-pill bg-surface-sunken" />
      </li>
    </ol>
  )
}

function PlanEditor({
  deck,
  saving,
  error,
  onDesign,
  onCancel,
}: {
  deck: WebGeneration
  saving: boolean
  error: string | null
  /** `null` — reja oʻzgarmagan, saqlash shart emas. */
  onDesign: (slides: WebPlanSlide[] | null) => void
  onCancel: () => void
}) {
  const t = useT()
  const [rows, setRows] = useState(() => rowsOf(deck))
  const [removed, setRemoved] = useState<{ title: string; before: PlanRow[] } | null>(null)
  const added = useRef(0)
  const focusKey = useRef<string | null>(null)
  const inputs = useRef(new Map<string, HTMLInputElement>())

  // "Bekor qilish" 5 s turadi.
  useEffect(() => {
    if (!removed) return
    const timer = window.setTimeout(() => setRemoved(null), UNDO_MS)
    return () => window.clearTimeout(timer)
  }, [removed])

  // Qoʻshilgan slayd sarlavhasiga fokus.
  useEffect(() => {
    const key = focusKey.current
    if (!key) return
    focusKey.current = null
    inputs.current.get(key)?.select()
  }, [rows])

  const edited = !unchanged(rows, deck)
  const empty = rows.some((row) => !row.fixed && row.title.trim() === '')
  // Muqovadan yuqoriga koʻchirib boʻlmaydi: birinchi tahrirlanadigan qatorda strelka yoʻq.
  const firstMovable = rows.findIndex((row) => !row.fixed)

  const rename = (key: string, title: string) =>
    setRows((list) => list.map((row) => (row.key === key ? { ...row, title } : row)))

  const moveUp = (at: number) =>
    setRows((list) => {
      const next = list.slice()
      const [above, row] = [next[at - 1], next[at]]
      if (!above || !row || above.fixed) return list
      next[at - 1] = row
      next[at] = above
      return next
    })

  const remove = (at: number) => {
    const row = rows[at]
    if (!row) return
    setRemoved({ title: row.title.trim() || t('deck.planUntitled'), before: rows })
    setRows(rows.filter((_, index) => index !== at))
  }

  const add = () => {
    added.current += 1
    const row: PlanRow = {
      key: `new${added.current}`,
      index: null,
      title: t('deck.planNewSlide'),
      fixed: false,
    }
    // Yakuniy "rahmat" oxirida qoladi — yangi slayd undan oldin.
    const last = rows[rows.length - 1]
    const at = last?.fixed && rows.length > 1 ? rows.length - 1 : rows.length
    focusKey.current = row.key
    setRows([...rows.slice(0, at), row, ...rows.slice(at)])
  }

  const submit = () => {
    if (!edited) return onDesign(null)
    onDesign(rows.map((row) => ({ index: row.index, title: row.title.trim() })))
  }

  const count = edited
    ? slidesLabel({ count: rows.length, max: null }, t)
    : slidesLabel({ count: deck.slide_count, max: deck.slide_max }, t)

  return (
    <>
      <PlanLayout
        deck={deck}
        status={
          <p className="text-body text-ink-muted">
            <span className="max-md:hidden">{purposeLabel(deck.purpose, t)} · </span>
            {count} · <span className="md:hidden">{t('deck.planHint')}</span>
            <span className="max-md:hidden">{t('deck.planHintLong')}</span>
          </p>
        }
        list={
          <>
            <ol aria-label={t('deck.planList')} className={listClass}>
              {rows.map((row, at) => {
                const n = at + 1
                return (
                  <li key={row.key} className={rowClass}>
                    <span className={numberClass}>{n}</span>
                    {row.fixed ? (
                      // Muqova va "rahmat" — koʻrinadi, lekin oʻzgarmaydi (`fixed_slides`).
                      <span className="flex min-h-11 flex-1 items-center px-2 text-body text-ink-muted">
                        {row.title}
                      </span>
                    ) : (
                      <>
                        <input
                          ref={(node) => {
                            if (node) inputs.current.set(row.key, node)
                            else inputs.current.delete(row.key)
                          }}
                          type="text"
                          value={row.title}
                          maxLength={MAX_TITLE}
                          aria-label={t('deck.planSlideTitle', { n })}
                          aria-invalid={row.title.trim() === '' || undefined}
                          onChange={(event) => rename(row.key, event.target.value)}
                          className="h-11 min-w-0 flex-1 rounded-sm border border-transparent bg-transparent px-2 text-body text-ink hover:border-line focus:border-line-strong aria-invalid:border-danger"
                        />
                        {at > firstMovable ? (
                          <button
                            type="button"
                            aria-label={t('deck.planMoveUp', { n })}
                            onClick={() => moveUp(at)}
                            className="flex size-11 shrink-0 items-center justify-center rounded-md text-ink-muted hover:bg-surface-sunken hover:text-ink"
                          >
                            <ArrowUp aria-hidden="true" size={18} strokeWidth={2} />
                          </button>
                        ) : (
                          <span aria-hidden="true" className="size-11 shrink-0" />
                        )}
                        <button
                          type="button"
                          aria-label={t('deck.planRemove', { n })}
                          disabled={rows.length <= 1}
                          onClick={() => remove(at)}
                          className="flex size-11 shrink-0 items-center justify-center rounded-md text-ink-muted hover:bg-surface-sunken hover:text-ink disabled:opacity-40"
                        >
                          <Trash2 aria-hidden="true" size={18} strokeWidth={1.75} />
                        </button>
                      </>
                    )}
                  </li>
                )
              })}
            </ol>
            <button
              type="button"
              onClick={add}
              disabled={rows.length >= MAX_SLIDES}
              className="flex min-h-12 items-center justify-center gap-2 rounded-md border border-dashed border-line text-body-strong text-brand-strong hover:bg-brand-soft disabled:opacity-50"
            >
              <Plus aria-hidden="true" size={18} strokeWidth={2} />
              {t('deck.planAdd')}
            </button>
          </>
        }
        action={
          <>
            {(error || empty) && (
              <p role="alert" className="text-caption text-danger">
                {error ?? t('deck.planEmptyTitle')}
              </p>
            )}
            <Button className="min-h-14 md:min-h-13" disabled={saving || empty} onClick={submit}>
              {t('deck.chooseDesign')}
              <ArrowRight aria-hidden="true" size={18} strokeWidth={2} className="md:hidden" />
            </Button>
          </>
        }
        onCancel={onCancel}
      />

      {/* Pastki panel (N_Reja) ustida — telefonda panel balandligi. */}
      {removed && (
        <div
          role="status"
          className="fixed inset-x-4 bottom-[calc(9.5rem+env(safe-area-inset-bottom))] z-20 flex min-h-13 items-center gap-2 rounded-md bg-ink py-1 pr-1 pl-4 text-surface shadow-card md:inset-x-auto md:right-8 md:bottom-8 md:w-100"
        >
          <span className="min-w-0 flex-1 truncate text-body">
            {t('deck.planRemoved', { title: removed.title })}
          </span>
          <button
            type="button"
            onClick={() => {
              setRows(removed.before)
              setRemoved(null)
            }}
            className="min-h-11 shrink-0 rounded-sm px-3 text-body-strong font-bold text-brand-soft hover:bg-surface/10"
          >
            {t('deck.planUndo')}
          </button>
        </div>
      )}
    </>
  )
}
