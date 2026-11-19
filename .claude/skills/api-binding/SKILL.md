---
name: api-binding
description: Sayt API'sining (/api/v1) endpointini frontendga ulash — types.ts, endpoints.ts, query-keys.ts va hook zanjiri, poll va mutatsiya invalidatsiyasi bilan. Use when wiring a new or changed endpoint ("endpoint ulash", "API chaqiruvi", "hook yoz", "so'rov qo'sh", "add an API call", "poll the deck status", "upload a file").
---

# Endpointni ulash

```
api-docs.json → api/types.ts → api/endpoints.ts → api/query-keys.ts → features/<f>/use-*.ts → komponent
```

## 1. Tip

`api-docs.json` → `components.schemas.<Nom>`. Nom aynan backenddagidek.

- `format: uuid` → `Uuid` (string alias), `format: date-time` → `DateTimeString`.
- `anyOf: [X, {type: null}]` → `X | null`. `required` da yo'q → `?:`.
- `enum` / `Literal` → string union (`'qisqa' | 'orta' | 'batafsil'`).
- Backend `status: str` (enum emas) — `string` qoldir, ma'lum qiymatlar
  `lib/labels.ts` da konstanta bo'lib turadi; noma'lumga tayyor bo'l.
- Sayt API'da pul — butun son (so'm), `Decimal` satr yo'q.

## 2. Endpoint

```ts
export const decksApi = {
  get: (id: Uuid, signal?: AbortSignal) => api.get<WebGeneration>(`/api/v1/decks/${id}`, undefined, signal),
  approve: (id: Uuid, body: WebApprove | null) => api.post<WebGeneration>(`/api/v1/decks/${id}/approve`, body),
}
```

Ochiq yo'llar (`security` yo'q) `api.get(..., { auth: false })` bilan — token yo'q
foydalanuvchi ham ko'radi (narx, janrlar, galereya).

Bayt yuklash:

```ts
upload: (file: File) =>
  api.raw<WebSource>('POST', `/api/v1/sources?filename=${encodeURIComponent(file.name)}`, file, {
    'Content-Type': 'application/octet-stream',
  }),
```

## 3. Kalit

`query-keys.ts`: `decks.all() → ['decks']`, `decks.detail(id) → ['decks', id]`,
`library.list(page) → ['library', 'list', page]`. Joyida yozilmaydi.

## 4. Hook

```ts
const FINAL = new Set(['outline_ready', 'done', 'failed', 'cancelled'])

export function useDeck(id: Uuid) {
  return useQuery({
    queryKey: queryKeys.decks.detail(id),
    queryFn: ({ signal }) => decksApi.get(id, signal),
    refetchInterval: (q) => (q.state.data && FINAL.has(q.state.data.status) ? false : 2000),
  })
}
```

Mutatsiya: javob to'liq obyekt bo'lsa `setQueryData`, so'ng
`.claude/rules/api.md` dagi jadval bo'yicha invalidatsiya. Optimistic update yo'q.
Rad javobi: `onError: (e) => toast.error(errorMessage(e, t))`; `no_funds`,
`not_subscribed`, `busy` — toast emas, tegishli oyna (sheet) ochiladi.

## 5. Test

`use-*.ts` uchun Vitest + MSW (yoki `fetch` mock): muvaffaqiyat, rad kaliti,
poll to'xtashi. `npm run typecheck` — `api.get<T>` ning `T` si aniq.
