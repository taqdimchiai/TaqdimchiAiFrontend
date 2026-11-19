---
description: Typecheck, lint va testlarni ishga tushirib, chiqqan xatolarni tuzatish
allowed-tools: Read, Edit, Grep, Glob, Bash(npm run typecheck:*), Bash(npm run lint:*), Bash(npm run format:*), Bash(npm test:*)
---

```bash
npm run typecheck
npm run lint
npm test
```

Xatolar bo'lsa tuzat va qayta ishga tushir. Faqat xatoga sabab bo'lgan joyni
o'zgartir — yo'l-yo'lakay refactor qilma. `any`, `@ts-ignore`, `eslint-disable`,
testni `skip` qilish — yo'q; haqiqiy sababni top. Tuzatish API kontrakti yoki
mahsulot qarorini talab qilsa — to'xta va so'ra.

Oxirida: nechta xato bor edi, nima qilindi, nima qoldi.
