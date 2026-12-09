# Status, limitations and test results

Last updated: December 9, 2026.

## Completed

- Official blueprint (guide dated March 18, 2026): 6 domains, 56 objectives, grouped into 18 lessons. Coverage matrix: 56 of 56 objectives have lesson sections and questions (`docs/COVERAGE-MATRIX.md`).
- All four Databricks Academy courses harvested page by page and video by video (5857, 5856, 5062, 5855), with the end-of-course quizzes passed. Course content is folded into 16 of 18 lessons; lessons 1.1 and 3.2 are not covered by the courses.
- 18 bilingual lessons: 87 sections, 18 course process maps plus a lesson architecture diagram each, key points, traps, comparisons, worked scenarios, 265 flashcards, knowledge checks, 127 matching pairs and 432 audio-lesson lines.
- 121 original bilingual questions (D1 19, D2 20, D3 31, D4 25, D5 10, D6 16) with per-option explanations, knowledge points, objective mapping and sources. Validator: 0 errors.
- Service encyclopedia (72 entries) and glossary (117 terms), both bilingual and searchable.
- Exam simulator sized to the real exam: 45 scored (6/6/14/10/4/5 by domain) plus 10 unscored, 90 minutes.
- Practice, FSRS flashcards, knowledge map, domain worlds, roadmap, gamification and progress pages from the AIP-C01 code base.
- Sign-in and sync code reused, with tables and cookies renamed `dbg_*` so a Neon database can be shared with the other tutors.

## Test results (December 9, 2026)

- `node scripts/validate.mjs`: 0 errors, 1 warning (one short stem).
- `npx tsc --noEmit`: passes.
- `next build`: passes; all lesson, service and world pages prerender.
- Local smoke test with `next start`: home, learn, a lesson, practice, exam, services, a service page, glossary, listen, map, blueprint, sources, flashcards, tutor and a world page return 200. The tutor answers in offline mode with course citations.

## Partial

- **Audio lessons:** the scripts are written (432 lines), but the MP3s are not rendered yet. The build container cannot reach the edge-tts service, so run `python scripts/build_audio.py` on your own computer (needs `pip install edge-tts` and ffmpeg). Until then the app falls back to browser speech.
- **AI tutor:** the live mode needs `ANTHROPIC_API_KEY` on Vercel. Tested in offline mode only.
- **Sign-in and cloud sync:** need `GITHUB_ID`, `GITHUB_SECRET`, `AUTH_SECRET` and `DATABASE_URL` on Vercel plus a GitHub OAuth App (see `DEPLOYMENT.md`). Not tested end to end here.

## Planned

- More questions for D5 and D6 so repeated mocks show fewer repeats.
- A second fact-check pass on the service encyclopedia and glossary.
- End-to-end tests (Playwright) and a CI workflow.

## Known limitations

- Practice percentages and readiness are study indicators, not official scores. Databricks does not publish a passing score.
- Databricks renames products often; content reflects documentation and courses checked in December 2026.
