# Databricks GenAI Engineer Quest: content specification

All learning content lives in `content/` as JSON (UTF-8, 2-space or 1-space indent). Every user-facing string is a bilingual object `{"en": "...", "zh": "..."}`. Both languages must carry **equal technical depth**: the Chinese is a full professional rendering, not a summary, and every `zh` string must contain Chinese characters (the validator checks this). Keep Databricks product names, API names and code in English inside Chinese text (e.g. "Unity Catalog 列掩码", "mlflow.genai.evaluate()").

Run `node scripts/validate.mjs` after writing; it must report 0 errors for your files.

## Source rules (critical)

1. **Scope** is controlled by the official exam guide (`content/blueprint.json`, retrieved 2026-12-06). Every lesson section, card, and question maps to real skill ids (e.g. `1.4.3`). Do not invent exam requirements or claim to know real exam questions.
2. **Facts** (limits, defaults, API names, feature behavior, product names and status) must be verified against current Databricks documentation (docs.databricks.com), the four Databricks Academy courses (notes in `research/courses/`), or the official library docs (mlflow.org, modelcontextprotocol.io). If you cannot verify a precise number, do not state it. Teach both the exam-guide name and the current product name.
3. Every lesson and question carries `sources: [{ "title": "...", "url": "https://..." }]` with real URLs you used.
4. **Originality**: never copy or paraphrase questions from Databricks Academy quizzes, practice tests, Udemy, ExamTopics or any dump. Write original scenarios with fictional companies.
5. Mark supplementary material (beyond the guide's named skills) with `"supplementary": true` on a section.

## Item-writing lessons from the CCDV-P exam (apply strictly)

The learner previously over-performed on a practice bank and under-performed on the real exam. Causes, and the rules that follow:

- **All options must fit the right pattern and differ on one exact knowledge point** (which service supports it, which feature, which default, which limit, which integration actually exists). No "obviously silly" distractors. A distractor is a real Databricks feature misapplied, a correct mechanism on the wrong service, a true fact that does not address the stated constraint, or a correct action for a different ask.
- **Mix stem types**: `design` (choose an architecture meeting constraints), `action` (what should the developer do / MOST cost-effective / LEAST operational overhead), `diagnostic` (what is the MOST likely cause / what do you conclude). At least 25% diagnostic.
- **Constraints carry the decision**: 2-4 constraints in the stem (latency, cost, compliance, region availability, operational overhead, data residency, scale). The correct answer must satisfy all of them; each distractor fails at least one, and the per-option explanation names which.
- **Stems 20-120 words** (EN). The Databricks associate exam uses concise scenarios, so keep stems short but specific (named feature, constraint, symptom). Avoid the word "best" alone; use exam-style qualifiers (MOST cost-effective, LEAST operational overhead, MOST secure, with the LEAST latency).
- **Multiple response** (≈20% of items): 5 options pick 2, or 6 options pick 3. Stem ends "(Select TWO.)" / "（选择两项。）".
- **Answer position**: spread correct answers evenly across positions; do not favor the longest option.
- **Difficulty**: 1 = associate-level recall applied, 2 = professional (default), 3 = hard multi-constraint/troubleshooting. Target mix 15% / 55% / 30%.

## File formats

### `content/lessons/<taskId>.json` (one per task, e.g. `1.4.json`)

```json
{
  "id": "1.4",
  "domain": "D1",
  "title": {"en": "...", "zh": "..."},
  "summary": {"en": "2-3 sentence overview", "zh": "..."},
  "objectives": [{"en": "By the end you can ...", "zh": "..."}],
  "sections": [
    {
      "id": "s1",
      "skills": ["1.4.1"],
      "heading": {"en": "...", "zh": "..."},
      "body": {"en": "...", "zh": "..."},
      "supplementary": false
    }
  ],
  "keyPoints": [{"en": "exam-critical, precise fact", "zh": "..."}],
  "comparisons": [
    {"title": {"en": "...", "zh": "..."},
     "columns": [{"en": "Option", "zh": "选项"}, {"en": "...", "zh": "..."}],
     "rows": [{"cells": [{"en": "...", "zh": "..."}, {"en": "...", "zh": "..."}]}]}
  ],
  "traps": [{"en": "Common wrong choice and why it is wrong", "zh": "..."}],
  "diagram": {
    "title": {"en": "...", "zh": "..."},
    "nodes": [{"id": "n1", "label": {"en": "...", "zh": "..."}, "service": "bedrock-kb", "x": 120, "y": 300, "kind": "service|data|user|external|decision"}],
    "edges": [{"from": "n1", "to": "n2", "label": {"en": "...", "zh": "..."}}]
  },
  "scenario": {"title": {"en": "...", "zh": "..."}, "context": {"en": "...", "zh": "..."}, "walkthrough": [{"en": "step", "zh": "..."}]},
  "flashcards": [{"id": "1.4-c1", "skill": "1.4.2", "front": {"en": "...", "zh": "..."}, "back": {"en": "...", "zh": "..."}}],
  "checks": [{"q": {"en": "...", "zh": "..."}, "options": [{"en": "...", "zh": "..."}], "answer": 0, "why": {"en": "...", "zh": "..."}}],
  "match": [{"term": {"en": "...", "zh": "..."}, "def": {"en": "...", "zh": "..."}}],
  "podcast": [{"speaker": "A", "en": "...", "zh": "..."}],
  "services": ["bedrock-kb", "opensearch"],
  "sources": [{"title": "...", "url": "https://docs.databricks.com/..."}]
}
```

Depth targets per lesson: one or more sections per skill in the task (every skill id of the task must appear in some section's `skills`); each section body 180-450 words EN with concrete service behavior, configuration choices, limits, trade-offs (security, cost, performance, operations), and troubleshooting signals; 8-14 keyPoints; 1-3 comparison tables; 5-8 traps; one architecture diagram (6-12 nodes, coordinates x 0-1000, y 0-600, left-to-right flow); one worked scenario (5-8 walkthrough steps); 10-16 flashcards; 4 checks (single answer, 4 options); 6-8 match pairs; podcast 18-28 lines alternating speakers A (host, curious engineer) and B (Databricks GenAI architect) that teach the task conversationally (each line 1-3 sentences).

Body text format (lightweight markdown rendered by the app): paragraphs separated by a blank line (`\n\n`), bullet lines starting with `- `, `**bold**`, `` `code` ``. No headings inside bodies, no HTML, no tables inside bodies.

`service` on diagram nodes and `services` arrays must use ids from `content/service-ids.json` (or omit `service` for generic nodes).

### `content/questions/<file>.json` (array)

```json
[
  {
    "id": "D1-T14-001",
    "domain": "D1",
    "task": "1.4",
    "skills": ["1.4.3"],
    "difficulty": 2,
    "kind": "design|action|diagnostic",
    "type": "single|multiple",
    "pick": 1,
    "stem": {"en": "...", "zh": "..."},
    "options": [
      {"text": {"en": "...", "zh": "..."}, "correct": true, "why": {"en": "Why this is correct: names the constraint it satisfies and the mechanism.", "zh": "..."}},
      {"text": {"en": "...", "zh": "..."}, "correct": false, "why": {"en": "Why wrong: the exact knowledge point / failed constraint.", "zh": "..."}}
    ],
    "explanation": {"en": "Overall reasoning: constraints → elimination → answer (60-150 words).", "zh": "..."},
    "knowledge": [{"en": "The precise fact being tested", "zh": "..."}],
    "services": ["opensearch"],
    "sources": [{"title": "...", "url": "https://..."}]
  }
]
```

`single`: exactly 4 options, exactly 1 correct, `pick` 1. `multiple`: 5 options with 2 correct (`pick` 2) or 6 options with 3 correct (`pick` 3). IDs: `D<domain>-T<task without dot>-<3 digits>` unique across the bank.

### `content/services/<group>.json` (array) and `content/glossary.json` (array)

Service: `{"id", "name", "zh": "official Chinese name or English name if no Chinese name is used", "category", "summary": {en,zh}, "capabilities": [{en,zh}] (4-8), "limits": [{en,zh}] (2-5 precise, verified), "useWhen": {en,zh}, "notWhen": {en,zh}, "examAngles": [{en,zh}] (2-4: how this service typically appears in exam scenarios), "related": [ids], "tasks": ["1.4", ...], "docs": "https://..."}`.

Glossary term: `{"id": "kebab-id", "term": {en,zh}, "def": {en,zh} (1-3 sentences), "services": [ids], "tasks": ["1.5"]}`.
