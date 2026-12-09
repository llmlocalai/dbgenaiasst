# Provenance

## Controlling source

The official **Databricks Certified Generative AI Engineer Associate exam guide** (dated March 18, 2026). Everything in `content/blueprint.json` (exam facts, the six domains and their weights, and the 56 objectives) comes from that guide. The Chinese objective text is this project's translation.

Exam facts used across the app: 45 scored questions plus up to 10 unscored, 90 minutes, single and multiple selection, online proctored. Domain weights: Design Applications 14%, Data Preparation 14%, Application Development 30%, Assembling and Deploying Apps 22%, Governance 8%, Evaluation and Monitoring 12%. The guide does not publish a passing score.

## Teaching sources

1. **Databricks Academy courses**, read page by page and video by video in December 2026, with the end-of-course quizzes taken (5857 100/100, 5062 95/100, 5855 100/100, 5856 100/100). Notes are in `research/courses/<id>/` of the project files:
   - 5857 Building RAG Agents with Agent Bricks
   - 5856 Building Agentic Applications on Databricks
   - 5062 Agent Evaluation on Databricks
   - 5855 Deploying and Monitoring Agent Applications on Databricks
2. **Databricks documentation** (docs.databricks.com, learn.microsoft.com/azure/databricks), cited per lesson, per question and per service entry.
3. Library documentation where a question names a library (MLflow, LangChain, PyMuPDF, unstructured, Hugging Face, MCP).

Demo videos had no captions, so video content was captured from the screen. Process maps in the lessons are redrawn from the course slides, not copied images.

## Product names (checked December 2026)

Databricks renamed several products after the exam guide was written. The app teaches the exam's name and the current one together:

| Exam guide name | Current name or status |
|---|---|
| Mosaic AI Vector Search | Databricks AI Search |
| Genie Spaces | Genie Agents |
| Mosaic AI Gateway / AI Gateway | Unity Gateway |
| Multi-Agent Supervisor | Supervisor Agent (marked legacy in the docs) |
| Agent Bricks Knowledge Assistant | Marked legacy; Genie Agents and the Agent Bricks CLI are recommended |
| Databricks Asset Bundles | Declarative Automation Bundles |
| Lakehouse Monitoring for GenAI | Production monitoring (MLflow 3) |

Course 5857's October 2026 change log removed the Knowledge Assistant and Supervisor Agent labs, but the exam still lists them, so lessons keep them.

## Course conflicts and how they were resolved

- Course 5855 calls the UC functions MCP server legacy in favour of `UCFunctionToolkit`, while 5856 still uses `McpServer.from_uc_function`. Both are taught.
- 5062's demo says `model` is optional for `{{ trace }}` judges; 5855 (December 2026) says it is required. The app teaches required.
- 5855 uses `ScorerSamplingConfig(sample_rate=...)`; `ScorerScheduleConfig` is an older name. The app teaches the 5855 form.

## Verified requirement versus supplementary material

- **Exam requirement:** an objective listed in the guide. Every lesson section, flashcard and question carries the objective ids it supports (see `docs/COVERAGE-MATRIX.md`).
- **Supplementary:** sections marked `supplementary: true` add context the guide does not list.
- Nothing claims to predict real exam questions.

## Question originality

All 121 questions were written for this project, following the CCDV-P item-writing rules: every option is plausible and fails on one specific, documented fact. The CCDV-P lesson that its practice bank was easier than the real exam was applied: distractors are real Databricks features misapplied or correct mechanisms for a different requirement. No Academy quiz question is reused as a practice question.

## Not fully verified

- The service encyclopedia (72 entries) and glossary (117 terms) were written from the course notes and cited docs without a separate per-entry web check.
- Some Academy features were in Beta during the courses (production monitoring, trace storage in Unity Catalog) and may change.
- Lessons 1.1 and 3.2 are not covered by the four courses and rely on documentation only.

## Templates evaluated

| Template | Decision |
|---|---|
| AIP-C01 Quest (own project) | Adopted as the code base |
| CCDV-P (own project) | Adopted through AIP-C01: auth, session, sync, event queue, FSRS, sound, exam runner, item-writing rules |
| shadcn/ui, Frontkit LMS, Quizzler UI | Layout and interaction ideas only; no code copied |
