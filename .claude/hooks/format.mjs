#!/usr/bin/env node
// PostToolUse hook: Claude tahrirlagan faylni Prettier bilan formatlaydi.
// Prettier hali o'rnatilmagan bo'lsa (loyiha skeletidan oldin) jim o'tadi.
import { existsSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
import { join, relative, isAbsolute } from 'node:path'

const FORMATTED = /\.(ts|tsx|js|jsx|mjs|css|json|md|html)$/
const SKIP = ['api-docs.json', 'package-lock.json']

let input = ''
for await (const chunk of process.stdin) input += chunk

const root = process.env.CLAUDE_PROJECT_DIR ?? process.cwd()
const file = JSON.parse(input || '{}').tool_input?.file_path
if (!file || !FORMATTED.test(file)) process.exit(0)

const rel = relative(root, file)
if (rel.startsWith('..') || isAbsolute(rel) || rel.includes('node_modules')) process.exit(0)
if (SKIP.some((name) => rel.replaceAll('\\', '/').endsWith(name))) process.exit(0)

const bin = join(root, 'node_modules', 'prettier', 'bin', 'prettier.cjs')
if (!existsSync(bin)) process.exit(0)

const result = spawnSync(process.execPath, [bin, '--write', '--log-level', 'warn', file], {
  cwd: root,
  encoding: 'utf8',
})
// Formatlash xatosi tahrirni to'xtatmaydi — faqat Claude'ga ko'rinadi.
if (result.status !== 0) process.stderr.write(result.stderr || 'prettier failed\n')
process.exit(0)
