#!/usr/bin/env node
// Saytga tegishli qismni (`/api/v1`) backend OpenAPI sxemasidan ajratib,
// `api-docs.json` ga yozadi. Admin va MCP yo'llari bu repoga kerak emas.
//
//   node scripts/sync-api.mjs                          # http://localhost:8000/openapi.json
//   node scripts/sync-api.mjs http://host/openapi.json # boshqa manzil
//   node scripts/sync-api.mjs ./openapi.json           # saqlangan fayl
import { readFile, writeFile } from 'node:fs/promises'

const source = process.argv[2] ?? 'http://localhost:8000/openapi.json'
const PREFIX = '/api/v1'

const spec = /^https?:\/\//.test(source)
  ? await (await fetch(source)).json()
  : JSON.parse(await readFile(source, 'utf8'))

const paths = Object.fromEntries(
  Object.entries(spec.paths).filter(([path]) => path.startsWith(PREFIX)),
)

// Faqat `/api/v1` ishlatadigan sxemalar — `$ref` larni tranzitiv kuzatamiz.
const all = spec.components?.schemas ?? {}
const used = new Set()
const walk = (node) => {
  if (Array.isArray(node)) return node.forEach(walk)
  if (!node || typeof node !== 'object') return
  for (const [key, value] of Object.entries(node)) {
    if (key === '$ref' && typeof value === 'string') {
      const name = value.split('/').pop()
      if (!used.has(name) && all[name]) {
        used.add(name)
        walk(all[name])
      }
    } else walk(value)
  }
}
walk(paths)

const schemas = Object.fromEntries([...used].sort().map((name) => [name, all[name]]))
const out = { ...spec, paths, components: { ...spec.components, schemas } }

await writeFile('api-docs.json', JSON.stringify(out, null, 2) + '\n', 'utf8')
console.log(`api-docs.json: ${Object.keys(paths).length} yo'l, ${used.size} sxema`)
