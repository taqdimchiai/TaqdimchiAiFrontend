import { useQueryClient } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'
import { ApiError, errorMessage } from '@/api/errors'
import { queryKeys } from '@/api/query-keys'
import { PageSkeleton } from '@/components/page-skeleton'
import { Button } from '@/components/ui/button'
import { useT } from '@/i18n'
import { usePricing } from '@/lib/catalog'
import { useMe } from '@/lib/me'
import { DesignView } from './design-view'
import { PlanView } from './plan-view'
import { CancelledView, FailedView, ReadyView, WorkingView } from './status-views'
import { stageOf, useDeck } from './use-deck'

/**
 * `/taqdimot/:id` — bitta sahifa, nima koʻrinishini `WebGeneration.status` hal qiladi
 * (docs/screens.md): reja yozilmoqda → reja → dizayn → tayyorlanmoqda → tayyor; xato, bekor.
 */
export function DeckPage() {
  const { id = '' } = useParams()
  // Yangi id — yangi holat (reja/dizayn tanlovi, "tasdiqlandi" belgisi).
  return <Deck key={id} deckId={id} />
}

function Deck({ deckId }: { deckId: string }) {
  const t = useT()
  const queryClient = useQueryClient()
  const deck = useDeck(deckId)
  const me = useMe()
  const pricing = usePricing()
  const location = useLocation()
  const nav = location.state as { fast?: unknown; approved?: unknown; design?: unknown } | null
  // N_Tolov "Dizaynni oʻzgartirish" — darhol dizayn ekrani.
  const [designing, setDesigning] = useState(nav?.design === true)
  // `queued` tasdiqlashdan keyin ham boʻladi — shu sahifada (yoki N_Tolov da) tasdiqlangan,
  // yoki rejasiz (`fast`) buyurtma qilingan boʻlsa, "tayyorlanmoqda".
  const [approved, setApproved] = useState(nav?.fast === true || nav?.approved === true)

  const status = deck.data?.status
  useEffect(() => {
    // Fayl tayyor — pul yechildi: balans qayta oʻqilsin.
    if (status === 'done') void queryClient.invalidateQueries({ queryKey: queryKeys.me.all() })
  }, [status, queryClient])

  if (deck.isPending) return <PageSkeleton label={t('screen.deck')} />
  if (deck.isError) {
    const missing = deck.error instanceof ApiError && deck.error.status === 404
    return (
      <div
        role="alert"
        className="mx-auto flex max-w-md flex-col items-center gap-4 py-16 text-center"
      >
        <p className="text-body text-ink">
          {missing ? t('deck.notFound') : errorMessage(deck.error, t)}
        </p>
        {missing ? (
          <Link to="/" className="min-h-11 content-center text-body-strong text-brand-strong">
            {t('deck.newDeck')}
          </Link>
        ) : (
          <Button onClick={() => void deck.refetch()}>{t('action.retry')}</Button>
        )}
      </div>
    )
  }

  const data = deck.data
  switch (stageOf(data, approved)) {
    case 'planning':
      return <PlanView deck={data} writing onDesign={() => undefined} />
    case 'plan':
      if (designing && me.data && pricing.data) {
        return (
          <DesignView
            deck={data}
            me={me.data}
            pricing={pricing.data}
            onBack={() => setDesigning(false)}
            onApproved={() => setApproved(true)}
            ordered={location.state}
          />
        )
      }
      if (designing && (me.isError || pricing.isError)) {
        return (
          <div
            role="alert"
            className="mx-auto flex max-w-md flex-col items-center gap-4 py-16 text-center"
          >
            <p className="text-body text-ink">{errorMessage(me.error ?? pricing.error, t)}</p>
            <Button
              onClick={() => {
                void me.refetch()
                void pricing.refetch()
              }}
            >
              {t('action.retry')}
            </Button>
          </div>
        )
      }
      if (designing) return <PageSkeleton label={t('deck.designTitle')} />
      return <PlanView deck={data} writing={false} onDesign={() => setDesigning(true)} />
    case 'working':
      return <WorkingView deck={data} />
    case 'ready':
      return <ReadyView deck={data} me={me.data} />
    case 'failed':
      return (
        <FailedView
          deck={data}
          onRetried={() => setApproved(data.progress?.outline_kept === true)}
        />
      )
    case 'cancelled':
      return <CancelledView />
  }
}
