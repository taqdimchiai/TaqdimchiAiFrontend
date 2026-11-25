import { useId, useState } from 'react'
import { errorMessage } from '@/api/errors'
import type { WebTopupOptions } from '@/api/types'
import { Button } from '@/components/ui/button'
import { useT } from '@/i18n'
import { formatSom } from '@/lib/format'
import { providerName, useStartTopup, useTopupOptions, type PendingDeck } from '@/lib/topup'

type Amount = { kind: 'pack'; value: number } | { kind: 'own'; text: string }

const choice = (on: boolean) =>
  on
    ? 'border-2 border-brand bg-brand-soft text-brand-strong'
    : 'border border-line-strong bg-surface-raised text-ink hover:bg-surface-sunken'

/**
 * Hisobni toʻldirish: paket yoki oʻz summasi, toʻlov tizimi, "… orqali toʻlash".
 * `page` — Hisob / M_Hisob (telefonda tugma pastda yopishgan); `sheet` — N_Balans
 * (`need` — yetmagan summa: shunga yetadigan eng kichik paket belgilanadi).
 */
export function TopupForm({
  variant,
  need,
  returnTo = null,
  deck = null,
}: {
  variant: 'page' | 'sheet'
  need?: number
  returnTo?: string | null
  /** N_Balans: toʻlovdan keyin N_Tolov shu tanlov bilan tayyorlashni davom ettiradi. */
  deck?: PendingDeck | null
}) {
  const t = useT()
  const options = useTopupOptions()

  if (options.isPending) {
    return (
      <div role="status" aria-busy="true" className="flex flex-col gap-3">
        <span className="sr-only">{t('topup.title')}</span>
        <div aria-hidden="true" className="grid grid-cols-2 gap-2 md:grid-cols-4">
          {Array.from({ length: 4 }, (_, index) => (
            <div key={index} className="h-14 animate-pulse rounded-md bg-surface-sunken" />
          ))}
        </div>
        <div aria-hidden="true" className="h-14 animate-pulse rounded-md bg-surface-sunken" />
      </div>
    )
  }
  if (options.isError) {
    return (
      <div role="alert" className="flex flex-col items-start gap-3">
        <p className="text-body text-ink">{errorMessage(options.error, t)}</p>
        <Button variant="secondary" onClick={() => void options.refetch()}>
          {t('action.retry')}
        </Button>
      </div>
    )
  }
  if (!options.data.enabled || options.data.providers.length === 0) {
    return <p className="rounded-md bg-surface-sunken px-4 py-3 text-body">{t('topup.off')}</p>
  }
  return (
    <Form variant={variant} need={need} returnTo={returnTo} deck={deck} options={options.data} />
  )
}

function Form({
  variant,
  need,
  returnTo,
  deck,
  options,
}: {
  variant: 'page' | 'sheet'
  need?: number
  returnTo: string | null
  deck: PendingDeck | null
  options: WebTopupOptions
}) {
  const t = useT()
  const start = useStartTopup(returnTo, deck)
  const packages = [...options.packages].sort((a, b) => a - b)
  const enough = need ? packages.find((pack) => pack >= need) : undefined
  const custom = options.max_amount > 0
  const firstPack = enough ?? packages[0]
  const [amount, setAmount] = useState<Amount>(
    firstPack !== undefined ? { kind: 'pack', value: firstPack } : { kind: 'own', text: '' },
  )
  const [provider, setProvider] = useState(options.providers[0] ?? '')
  const sumId = useId()
  const ownId = useId()
  const hintId = useId()
  const providerId = useId()

  const typed = amount.kind === 'own' ? Number.parseInt(amount.text, 10) : NaN
  const ownValid =
    Number.isFinite(typed) && typed >= options.min_amount && typed <= options.max_amount
  const ownInvalid = amount.kind === 'own' && amount.text !== '' && !ownValid
  // Koʻpidan oshsa — shuni aytamiz; aks holda doim "Kamida …" (Hisob maketi).
  const ownTooMuch = ownInvalid && typed > options.max_amount
  const value = amount.kind === 'pack' ? amount.value : ownValid ? typed : null
  const busy = start.isPending || start.isSuccess
  const sheet = variant === 'sheet'
  const name = providerName(provider)

  const pay = () => {
    if (value === null || busy) return
    start.mutate({ amount: value, provider })
  }

  const ownField = custom && (!sheet || packages.length === 0) && (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={ownId} className="px-1 text-caption text-ink-muted">
        {t('topup.own')}
      </label>
      <input
        id={ownId}
        type="text"
        inputMode="numeric"
        autoComplete="off"
        aria-describedby={hintId}
        aria-invalid={ownInvalid}
        value={amount.kind === 'own' ? amount.text : ''}
        onChange={(event) =>
          setAmount({ kind: 'own', text: event.target.value.replace(/\D/g, '').slice(0, 10) })
        }
        className="min-h-13 w-full rounded-md border border-line-strong bg-surface-raised px-4 text-body text-ink placeholder:text-ink-muted aria-invalid:border-danger md:max-w-80"
      />
      <span
        id={hintId}
        className={`px-1 text-caption ${ownInvalid ? 'text-danger' : 'text-ink-muted'}`}
      >
        {ownTooMuch
          ? t('topup.max', { max: formatSom(options.max_amount, t) })
          : t('topup.min', { min: formatSom(options.min_amount, t) })}
      </span>
    </div>
  )

  const payBlock = (
    <div className="flex flex-col gap-1.5">
      {start.isError && (
        <p role="alert" className="text-caption text-danger">
          {errorMessage(start.error, t)}
        </p>
      )}
      <Button
        className={`min-h-13 w-full ${sheet ? '' : 'md:w-auto md:self-start md:px-7'}`}
        disabled={value === null || busy}
        onClick={pay}
      >
        {t('topup.payWith', { provider: name })}
      </Button>
      <span className={`text-center text-caption text-ink-muted ${sheet ? '' : 'md:text-left'}`}>
        {sheet ? t('topup.noteShort') : t('topup.note')}
      </span>
    </div>
  )

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-2.5">
        {packages.length > 0 && (
          <>
            <span id={sumId} className="px-1 text-caption text-ink-muted">
              {t('topup.amount')}
            </span>
            <div
              role="radiogroup"
              aria-labelledby={sumId}
              className={`grid gap-2 md:gap-3 ${
                sheet
                  ? 'grid-cols-3'
                  : 'grid-cols-2 md:grid-cols-[repeat(auto-fill,minmax(150px,1fr))]'
              }`}
            >
              {packages.map((pack) => {
                const on = amount.kind === 'pack' && amount.value === pack
                return (
                  <button
                    key={pack}
                    type="button"
                    role="radio"
                    aria-checked={on}
                    onClick={() => setAmount({ kind: 'pack', value: pack })}
                    className={`flex min-h-14 flex-col items-center justify-center gap-0.5 rounded-md px-2 text-body-strong ${choice(on)}`}
                  >
                    {formatSom(pack, t)}
                    {pack === enough && (
                      <span className="text-caption text-brand-strong">{t('topup.enough')}</span>
                    )}
                  </button>
                )
              })}
            </div>
          </>
        )}
        {ownField}
      </div>

      {options.providers.length > 1 && (
        <div className="flex flex-col gap-2.5">
          <span id={providerId} className="px-1 text-caption text-ink-muted">
            {t('topup.provider')}
          </span>
          <div
            role="radiogroup"
            aria-labelledby={providerId}
            className="grid grid-cols-3 gap-2 md:max-w-130 md:gap-3"
          >
            {options.providers.map((key) => {
              const on = key === provider
              return (
                <button
                  key={key}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  onClick={() => setProvider(key)}
                  className={`min-h-14 rounded-md px-2 text-body-strong ${choice(on)}`}
                >
                  {providerName(key)}
                </button>
              )
            })}
          </div>
        </div>
      )}

      {sheet ? (
        payBlock
      ) : (
        // M_Hisob: telefonda tugma pastki menyu ustida yopishgan; kompyuterda — joyida.
        <div className="fixed inset-x-0 bottom-above-nav z-10 border-t border-line bg-surface-raised px-4 pt-3 pb-3 md:static md:border-0 md:bg-transparent md:p-0">
          {payBlock}
        </div>
      )}
    </div>
  )
}
