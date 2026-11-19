---
name: trello-tasks
description: Keep the "Taqdimchi" Trello board in step with the work done in this repository — find or create the card for a task before starting, move it through Jarayonda → Tekshiruvda → Bajarildi as the work moves, and leave a comment with what changed (commits, tests, what is left). Use at the start and end of every coding task in this project, whenever the user names a task, a card, "Trello", "board", "karta", "vazifa", "task", asks what to do next ("keyingi ish", "nima qilamiz"), or when a new piece of work, bug or idea turns up that is out of the current scope.
---

# Tasks live on Trello

The board is **Taqdimchi** — https://trello.com/b/yrk5WQQ3/taqdimchi. It is the
one list of what is being done, what is next and what is finished; a task that
exists only in a chat is a task nobody will find again. This skill does not
change *how* code is written (that is `CLAUDE.md`); it says what the board must
show before, during and after.

## The tool

The board is reached through the REST API with the **backend repo's**
`scripts/trello.py` — this repo has no copy and no Python. The key and token
are `TRELLO_KEY` / `TRELLO_TOKEN` in the backend's `.env`; never copy them into
this repo. The claude.ai Trello connector is not used — it times out.

Below, `trello` stands for:

```bash
cd D:/taqdimchi/TaqdimchiAiBackend && uv run --no-sync python scripts/trello.py
```

```bash
trello cards [list]        # id, name, url; no list = the whole board
trello card <id>           # description, labels, checklists, comments
trello search <text>
trello create <list> <name> --desc "…" --labels blue,red
trello move <id> <list> [--pos top|bottom]
trello comment <id> <text>
trello checklist <id> <name> <item> [<item> …]
trello check <item_id> --card <id>
trello done <id>           # mark the card complete
```

`<id>` is the card's **number** on the board (`217` or `#217`); the long id
and the short link work too. Every listing prints the number first.

**Name a card to the user by its number: `#217` — then its name and URL.**
That number is what the team says and searches for; a long hex id or a
short link (`kTEThOGL`) means nothing to a person.

If the keys are missing or Trello does not answer, say so once in the reply and
do the coding work anyway — the board is a record, never a gate.

## The board

Read the card **📖 Board qanday ishlaydi** in 📌 Maʼlumot if anything below
looks out of date; it is the board's own rulebook and wins over this file.

| `<list>` | List | Meaning |
| --- | --- | --- |
| `info` | 📌 Maʼlumot | Standing facts. Never move or close these cards |
| `ideas` | 💡 Gʻoyalar | Unsorted ideas |
| `backlog` | 📋 Backlog | Decided, not yet scheduled; most important on top |
| `week` | 🎯 Shu hafta | This week (5–8 cards) |
| `doing` | 🔨 Jarayonda | Being worked on now (2–3 at most) |
| `review` | 👀 Tekshiruvda | Code done; waiting for a manual check, a deploy or the user's yes |
| `done` | ✅ Bajarildi | Finished |

Labels (unnamed on the board; the colour is the meaning, and `--labels` takes
the colour). Every card gets at least one direction label:

| Colour | Direction |
| --- | --- |
| 🔵 `blue` | Backend — bot, worker, core, FastAPI (`TaqdimchiAiBackend`) |
| 🟣 `purple` | Admin panel frontend |
| 🟢 `green` | Landing / site (this repo — the web app) |
| 🟠 `orange` | Marketing |
| 🟡 `yellow` | Design — templates, UI, brand |
| 🔴 `red` | Urgent — a production bug, anything touching money |

Work in this repository is 🟢 almost always; a screen from the design canvas is 🟢 + 🟡;
a payment/balance bug is 🟢 + 🔴. What the site needs from the API is its own 🔵 card.

## Writing a card

The board is read by people, in Uzbek: **card names, descriptions, checklist
items and comments are in Uzbek Latin** with the correct `oʻ`/`gʻ` (U+02BB)
and `ʼ` (U+02BC) — the same orthography rule `CLAUDE.md` sets for the bot.
Code, paths, commands and commit hashes stay as they are, in backticks.

- **Name**: starts with a verb and says the result — "Admin panelda
  foydalanuvchini bloklash", not "Admin: bloklash tugmasi". A phase item keeps
  its number at the end: "Unsplash adapterini qoʻshish (14.5)".
- **Description**: where it comes from (`docs/phase-….md` → section, or "user
  soʻrovi"), why it matters in one line, then *Qilish kerak* — the concrete
  steps, files and tests. Enough for someone who never saw this chat.
- A task with more than three steps gets a checklist named **Qadamlar**; tick
  items off as they are done instead of rewriting the description.

## 1. Before the work — find the card

1. Read the board once: `cards`. Look in `doing`, `week`, `review` and
   `backlog` for a card that *is* this task (same file, same phase number, same
   bug). Use `search` when the board is long.
2. **Found** → `move <id> doing` and read its description and comments with
   `card <id>`: they may carry decisions made earlier.
3. **Not found** → `create doing …` with a name, description and label as
   above. Do not ask first; the user asked for every task to be on the board.
4. Say in one line which card it is: `#<number>`, its name and its URL.

Skip the card only for a question that changes nothing (explaining code,
reading a log) or a task that takes one trivial edit — a typo is not a card.
If unsure, make the card; an extra card costs less than a lost task.

If `doing` already holds three or more *other* cards, mention it — the board
says 2–3 at most — but carry on.

## 2. During the work

- Tick checklist items as they are finished (`check`).
- Something worth doing that is **outside this task** (a bug seen in passing,
  a missing test, a stale doc): `create backlog …` (or `ideas` if it is only a
  thought) with enough context to act on later, and say so in one line. Do not
  widen the current task to swallow it.
- A decision made with the user mid-task that the next person will need
  ("narx 12 ga koʻtarilmaydi", "Pixabay emas, Unsplash") goes into a `comment`
  on the card when it is made, not only at the end.

## 3. After the work — report on the card

Add one `comment` in Uzbek:

```
✅ Qilindi: <one or two lines — what changed, for a reader, not a diff>
Commit: `<short hash>` <subject>          (or: commit qilinmagan)
Testlar: `npm run typecheck && npm run lint && npm test` — <N passed / what failed and why>
Qoldi: <what is not done, or "hech narsa">
```

Report tests as they actually ran: a failure is written as a failure, a test
not run is written as not run.

Then move the card:

- → **`review`** when the code is done but something only a person can do
  remains: a check in the browser at 390px and 1440px, a sign-in through the real bot, a deploy, a migration on
  production, the user's approval of a design. Put that remaining step in
  *Qoldi*.
- → **`done`** (and `done <id>` to mark it complete) only when nothing is left
  — merged or committed, tests green, nothing to check by hand. When the user
  confirms a card in `review`, move it here.
- Back to **`week`** / **`backlog`** when the work stopped half way; the
  comment says where it stopped.

Never archive a card, never move an `info` card, and never change or close a
card that is not the one being worked on without the user saying so — the
board belongs to the team.

## 4. "What next?"

When the user asks what to do next, read `doing` first (unfinished work beats
new work), then `week` top to bottom, then `review` for anything waiting on
them. Propose one or two cards by name and URL with a line on why; start only
when they pick one — then begin at step 1.
