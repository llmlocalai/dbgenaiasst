# Databricks GenAI Engineer Quest

A gamified, bilingual (English and Simplified Chinese) study platform for the **Databricks Certified Generative AI Engineer Associate** exam (guide dated March 18, 2026). It is built on the AIP-C01 Quest code base (itself built on the CCDV-P tutor) and reuses its GitHub sign-in, session handling and Postgres sync.

> Independent study aid. Not affiliated with or endorsed by Databricks. All questions are original. Practice percentages are not official scores and do not guarantee a result.

## What is in it

| Area | What you get |
|---|---|
| Blueprint | 6 domains, 18 lesson groups and 56 objectives from the official exam guide, with a coverage matrix at `/blueprint` (56 of 56 covered) |
| Lessons | 18 lessons (87 sections) with an architecture diagram, 18 process maps redrawn from the four Databricks Academy courses, key points, traps, comparisons, a worked scenario, flashcards, knowledge checks and a matching game. Both current and former product names are taught (AI Search, Genie Agents, Unity Gateway, Supervisor Agent, Declarative Automation Bundles) |
| Academy courses | Content folded in from 5857 RAG Agents with Agent Bricks, 5856 Building Agentic Applications, 5062 Agent Evaluation and 5855 Deploying and Monitoring Agent Applications; course-sourced sections carry a course chip |
| Question bank | 121 original scenario questions (D1 19, D2 20, D3 31, D4 25, D5 10, D6 16) with per-option explanations, knowledge points, objective mapping and sources |
| Exam simulator | Full mock (55 questions: 45 scored + 10 unscored, 90 minutes, official domain weights), domain, task and quick exams; flag and review; timed auto-submit; results by domain |
| Practice | Smart, new-only, missed-only and all modes, filtered by domain or task |
| Memory | 265 flashcards scheduled with FSRS, a global review queue and per-lesson decks |
| Audio | A two-host audio lesson per lesson in English, Chinese or English then Chinese (432 lines), rendered with edge-tts (Chinese voice zh-CN-XiaoxiaoNeural) |
| AI tutor | Socratic, explain and quiz modes grounded in the course content with citations. Falls back to course retrieval when no API key is set |
| Reference | Service encyclopedia (72 Databricks features and libraries), bilingual glossary (117 terms), sources and provenance page |
| Gamification and progress | XP, levels, badges, streaks, daily quests, arcade games, readiness indicator, mastery by domain and task, export and import |
| Accounts | GitHub sign-in. Progress is saved in the browser and synced to Postgres (tables prefixed `dbg_`) |

## Run locally

```powershell
npm install
npm run dev
```

Open http://localhost:3000. Everything except sign-in, cloud sync and the live AI tutor works with no configuration.

Other scripts:

```powershell
npm run validate        # check every content file against docs/CONTENT-SPEC.md
npm run coverage        # regenerate docs/COVERAGE-MATRIX.md
npm run build           # production build
python scripts/build_audio.py   # render the audio lessons (needs edge-tts and ffmpeg; run on your own computer)
```

## Configuration

All variables are optional. Without them, the app runs in local-only mode.

| Variable | Purpose |
|---|---|
| `GITHUB_ID`, `GITHUB_SECRET` | GitHub OAuth App credentials (sign-in) |
| `AUTH_SECRET` | Long random string used to sign session cookies |
| `AUTH_ALLOWED_LOGINS` | Optional comma-separated GitHub logins allowed to sign in |
| `DATABASE_URL` or `POSTGRES_URL` | Neon / Vercel Postgres connection string (sync, events, server-graded answers) |
| `ANTHROPIC_API_KEY` | Enables the live AI tutor. When sign-in is configured, only signed-in users can use it |
| `TUTOR_MODEL` | Optional model override for the tutor (default `claude-opus-5-5`) |

See [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) for Vercel and GitHub OAuth setup.

## Documentation

- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md): how the app is built, what was reused from CCDV-P, data flow
- [docs/COVERAGE-MATRIX.md](docs/COVERAGE-MATRIX.md): every official skill traced to lessons, cards, questions, services and sources
- [docs/PROVENANCE.md](docs/PROVENANCE.md): sources, verified requirements versus supplementary material, service changes, template evaluation
- [docs/STATUS.md](docs/STATUS.md): completed, partial and planned work, known limitations, test results
- [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md): deployment steps
- [docs/CONTENT-SPEC.md](docs/CONTENT-SPEC.md): content schemas and item-writing rules
