# Hands-on labs track (/labs)

A bilingual (EN/中文) hands-on track built from the four Databricks Academy courses the learner worked through in
November 2026 (notebooks in the sibling folder `DBNov2026`). Each lab turns one course module into a worked example
(explain → run → read the output → why it matters), "try it yourself" exercises with hints and solutions, a process
map, key points, traps, a knowledge check and flashcards. Every lab links back to the Databricks 101 lessons that
explain the workspace features it uses and to the exam lessons whose objectives it practises.

- Pages: `app/labs/page.tsx` (lab path, coverage matrix), `app/labs/[id]/page.tsx` (one lab, `components/LabClient.tsx`)
- Content: `content/labs/h01.json` … `h16.json`
- Check: `node scripts/validate_labs.mjs` (schema, bilingual completeness, link targets, minimum counts)

## Lab plan

| Lab | Course | Notebooks | Topic |
|---|---|---|---|
| h01 | 5857 RAG | 01 Lecture, 03 Lab | Lakebase Search: vector, keyword and hybrid SQL over pgvector |
| h02 | 5857 RAG | 02 Demo | A Genie Agent over unstructured documents |
| h03 | 5857 RAG | 04 Lecture, 05 Demo | PDFs to structured data: ai_parse_document, ai_classify, ai_extract, VARIANT |
| h04 | 5857 RAG | 06 Lecture, 07 Lab, 08 Appendix | Chunking PDFs and building and querying an AI Search index |
| h05 | 5856 Agentic | 01 Lecture, 02 Demo | Agent tools: Unity Catalog SQL and Python functions, MCP |
| h06 | 5856 Agentic | 03 Lab | Assessing and fixing agent tools (names, type hints, docstrings) |
| h07 | 5856 Agentic | 04 Lecture, 05 Demo, 06 Lab, YAML files | OpenAI Agents SDK: single agent, supervisor and handoffs |
| h08 | 5856 Agentic | 07 Demo, 08 Lab | LangChain and DSPy agents on Databricks |
| h09 | 5062 Eval | 1.1–1.3, 2.1, 2.2 | Evaluation framework, eval datasets and built-in judges |
| h10 | 5062 Eval | 2.3–2.6 | Guideline judges and custom judges (make_judge, @scorer) |
| h11 | 5062 Eval | 2.7 Lab, 3.1, 3.2 Lab, app files, Appendix | Applying evaluation, developer and SME feedback, review app |
| h12 | 5855 Deploy | 1 Lecture, 2 Demo | Deploying an observable agent as a Databricks App with bundles |
| h13 | 5855 Deploy | 3 Lecture, 4 Demo | Tracing for production agents: spans, attributes, sessions, search |
| h14 | 5855 Deploy | 5 Lecture, 6 Lab | Online evaluation of multi-turn conversations |
| h15 | 5855 Deploy | 7 Lab | Backfilling scorers and querying traces in Unity Catalog with SQL |
| h16 | 5855 Deploy | 8 Appendix, fleet ebook | Agent Bricks CLI and operating agent fleets |

## Schema (`lib/types.ts`, `Lab`)

Every human-readable string is a `Bi` pair `{ "en": "...", "zh": "..." }`. The Chinese is a one-to-one translation
of the English: same paragraphs, same bullets, same order, same code fences, so "both" mode reads line against line.
Product, API, function and UI names stay in English inside the Chinese text (`Unity Catalog`, `ai_parse_document`,
**Catalog Explorer**), the way the Databricks Chinese docs do.

```
Lab
  id            "h01"
  course        { id: "5857", title: Bi, notebooks: ["03 Lab - Information Retrieval with Lakebase Search", ...] }
  title, summary: Bi           minutes: number (time to work through it)   level: 1 | 2 | 3
  objectives    Bi[] (3–6, start with a verb)
  setup         Bi markdown: compute, catalog/schema, endpoints, what must exist first
  concepts      [{ id, heading: Bi, body: Bi }]   2–4 short explanations needed before the hands-on part
  parts         [{ id, title: Bi, intro: Bi, steps: LabStep[] }]   2–5 parts, 8+ steps in total
     LabStep    { id, title: Bi, explain: Bi, code?: Code, lang?: CodeLang, output?: Code, why?: Bi, pitfall?: Bi, links?: LabLink[] }
  exercises     [{ id, level, title: Bi, task: Bi, hints: Bi[], solution: Code, lang?, explain: Bi }]   3–6
  diagram       Diagram (same renderer as the lessons: 1000×600 canvas, nodes x 80..920, y 40..560, optional steps)
  keyPoints     Bi[] (5–8)     traps: Bi[] (3–6)
  checks        [{ q: Bi, options: Bi[], answer: index, why: Bi }]  (5–8, vary the answer index)
  flashcards    [{ id, front: Bi, back: Bi }]  (6–10)
  links         LabLink[]: at least 2 to Databricks 101 lessons and 2 to exam lessons, each with a one-line "why"
  services      service ids from content/service-ids.json
  sources       [{ title, url }]  docs.databricks.com / learn.microsoft.com pages

Code     = string | Bi   (Bi only when comments are translated; en and zh must have the same number of lines)
CodeLang = python | sql | bash | yaml | toml | json | text
LabLink  = { kind: "101" | "exam" | "lab" | "service", id, anchor?: section id, why: Bi }
```

## Writing rules

- Explanations are written in our own words. Never paste the notebooks' markdown. Code may be adapted from the
  notebooks, trimmed to what the step teaches (aim for under 30 lines per step), with catalog and user names replaced
  by placeholders such as `<catalog>.<schema>`.
- Each step answers: what do I run, what do I see, why does it matter, and what goes wrong. `output` shows a short,
  realistic result (a few rows, a printed dict), clearly abbreviated with `...`.
- Exercises are new variations, not copies of the course's TODO cells: change the question, the filter, the weighting,
  the judge, the guideline. Hints go from gentle to nearly the answer. The solution is runnable code.
- Use current product names and give the exam-guide name once where they differ (AI Search, formerly Vector Search;
  Genie Agents, formerly Genie spaces; Unity Gateway, formerly AI Gateway; Declarative Automation Bundles, formerly
  Databricks Asset Bundles). See docs/PROVENANCE.md.
- Plain, conversational sentences. No em-dashes. Markdown supports **bold**, `code`, *italic*, bullets, numbered
  lists, tables and fenced code; links are not rendered inside text, so links go in `links`.

## Link targets

Databricks 101 (`kind: "101"`, anchor = section id):

| id | Lesson | Section ids |
|---|---|---|
| b01 | The big picture | s-what, s-account, s-planes, s-switcher, s-sidebar, s-objects, s-personas, s-names |
| b02 | Workspace, Recents, Discover, Marketplace | s-workspace, s-new, s-git, s-discover, s-market, s-genie-code |
| b03 | Unity Catalog | s-why, s-hierarchy, s-managed, s-grants, s-explorer, s-medallion, s-delta |
| b04 | Compute and SQL warehouses | s-why, s-cluster, s-allpurpose, s-access, s-warehouse, s-pools, s-choose |
| b05 | Data engineering | s-lakeflow, s-ingest, s-pipelines, s-jobs, s-runs, s-designer, s-bundles |
| b06 | SQL and analytics, Genie Agents | s-editor, s-history, s-dash, s-alerts, s-genie, s-metric, s-tools |
| b07 | AI and ML: Playground, Agents, Gateway, Experiments, Serving | s-map, s-playground, s-agents, s-gateway, s-experiments, s-features, s-models, s-serving |
| b08 | App switcher: Genie One, Lakebase, Apps, Lakewatch | s-switcher, s-genie-one, s-lakebase, s-projects, s-apps, s-lakewatch, s-together |
| b09 | End-to-end workflows | s-pattern, s-bi, s-ml, s-agent, s-app, s-ops, s-decide |
| b10 | History and rename decoder | s-eras, s-decoder, s-families, s-legacy, s-stay |

Exam lessons (`kind: "exam"`): 1.1, 1.2, 1.3, 2.1, 2.2, 2.3, 3.1, 3.2, 3.3, 3.4, 4.1, 4.2, 4.3, 4.4, 4.5, 5.1, 6.1, 6.2
(titles in `content/blueprint.json`; section ids `s1..s5` and Academy sections `ac1..ac4`).

## Cross-links wired in code

- Lab → original Academy course pages: `LAB_ACADEMY` in `lib/content.ts` (keys from `content/academy-links.json`), shown on the
  Overview tab and in the sidebar. A lab JSON may override it with an `academy` array.
- 101 and exam lessons → labs: `labsFor()` in `lib/content.ts` feeds the "Practise it hands-on" card in `LessonClient`.
- AI tutor: lab concepts and worked steps are indexed in `lib/retrieve.ts`.
- The lab JSON was generated by per-course build scripts kept outside the repo; edit the JSON directly and rerun the validator.
