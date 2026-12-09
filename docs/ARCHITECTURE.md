# Architecture

## Stack

- Next.js 16 (App Router) with React 19 and TypeScript. Content pages are statically generated at build time (169 pages).
- State: a zustand store persisted to `localStorage` under `dbgenai-quest` (`lib/store.ts`).
- Spaced repetition: `ts-fsrs` (target retention 90%, maximum interval 60 days).
- Database: Neon serverless Postgres (`@neondatabase/serverless`), optional.
- AI tutor: Anthropic TypeScript SDK (`@anthropic-ai/sdk`), optional.
- Fonts: Inter, JetBrains Mono and Noto Sans SC through `next/font`.
- No CSS framework. One design system in `app/globals.css` with dark (default) and light themes, domain colours `--d1`…`--d5`, and `prefers-reduced-motion` support.

## Reused from CCDV-P

| CCDV-P piece | Where it lives here | Changes |
|---|---|---|
| GitHub OAuth login, callback, logout, `me` routes | `app/api/auth/*` | Cookie names `dbg_session` / `dbg_oauth_state`, redirects to `/progress/`, user agent |
| HMAC-signed session cookie and account-keyed sync id | `lib/auth.ts` | New key-derivation seeds so CCDV-P, AIP-C01 and this app's sessions never collide |
| Browser-to-Postgres state sync and event queue | `lib/sync.ts`, `lib/events.ts`, `components/SyncAgent.tsx`, `app/api/state` | Renamed keys; returns 503 when no database is configured |
| Database bootstrap | `lib/db.ts` | Tables renamed `dbg_*` so they can share a Neon database with the other tutors |
| Sound effects, hydration hook | `lib/sfx.ts`, `lib/useHydrated.ts` | Unchanged |
| Exam runner, FSRS flashcards, item-writing rules | `components/ExamClient.tsx`, `components/Flashcards.tsx`, `docs/CONTENT-SPEC.md` | Rebuilt for the Databricks blueprint (55 items, 45 scored + 10 unscored, 90 minutes) |

There is no second login system. If GitHub credentials are absent, sign-in is hidden and the app works locally.

## Content pipeline

1. `research/exam-guide/*.md`: the official exam guide in English and Simplified Chinese, converted to Markdown.
2. `scripts/build_blueprint.py` parses it into `content/blueprint.json` (exam facts, domains, weights, tasks, skills in both languages).
3. Lessons (`content/lessons/<task>.json`), questions (`content/questions/*.json`), services (`content/services/*.json`) and the glossary follow `docs/CONTENT-SPEC.md`.
4. `scripts/validate.mjs` enforces the schema: skill ids exist, service ids exist, bilingual fields are present, multiple-response counts match, correct positions are balanced, stems and explanations are within length ranges.
5. `scripts/build_audio.py` renders each lesson's two-host script to `public/audio/<task>.<en|zh>.mp3` with edge-tts neural voices (Mandarin: zh-CN-XiaoxiaoNeural) and writes per-line timings to `content/audio-cues.json`. Needs ffmpeg; rerun after editing a podcast script (`--only 1.1 --force`).
6. `lib/content.ts` loads and caches content on the server. Pages pass only what each client needs (for example, a light question index for analytics).

## Learning engine

- **Selection** (`lib/analytics.ts`): smart mode orders unseen, then missed, then stale questions and round-robins across tasks so a session is not dominated by one task.
- **Mock blueprint:** scored items per domain D1 20, D2 17, D3 13, D4 8, D5 7, plus unscored 3/3/2/1/1, shuffled together. Unscored items are hidden until review.
- **Options are shuffled** on every presentation. Picks are stored as original indices, so the server can grade them.
- **Readiness:** per-domain accuracy shrunk toward 50% (prior weight 4), weighted by the official domain weights, blended 50/50 with the last two full mocks. Shown only after at least 40 answers across at least 4 domains, always with the "not an official score" note.
- **Gamification:** XP (12 for a first correct answer, 6 for a repeat, 2 for an attempt, none during exams; 10 per section read; exam completion bonus), 10 levels, 19 badges defined as pure predicates (`lib/badges.ts`), streaks with up to three freezes, three deterministic daily quests (`lib/quests.ts`).

## Server

| Route | Purpose |
|---|---|
| `GET/PUT /api/state` | Load or save the learner snapshot (last writer wins, never overwritten by an older snapshot) |
| `POST /api/events` | Store the event queue; re-grade every answer against the content answer key (client "ok" is not trusted); record submitted exams |
| `POST /api/tutor` | AI tutor. Retrieves course passages (`lib/retrieve.ts`, TF-IDF over lessons, glossary and services, with Chinese bigrams), then streams a Claude answer grounded in them. Without a key, or for a signed-out user when sign-in is configured, it returns the retrieved passages instead |
| `/api/auth/*` | GitHub OAuth (reused) |
| `GET /api/health` | Health check |

Tutor safeguards: input validation, 20-turn and 4,000-character limits, 12 requests per minute per user or IP (in-memory), stable cached system prompt, refusal and error handling with an offline fallback, and server-side refusal fallbacks.

## Tables

`dbg_learner_state` (snapshot per sync id), `dbg_learner_event` (append-only events), `dbg_answer_attempt` (server-graded answers), `dbg_mock_attempt` (submitted exams). They are created on first use.
