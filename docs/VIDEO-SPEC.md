# Narrated video lessons: script specification

Each lesson has a script at `content/video/<lessonId>.json`. `scripts/build_video.py` turns it into a 1920x1080 MP4 per language (edge-tts narration, one slide per scene, the current step highlighted, subtitles) plus a deep-dive MP3. `content/video/4.4.json` is the reference example: read it in full before writing a new one.

Check a script with `python scripts/check_video.py --only <id>` (0 errors required) and look at stills with `python scripts/check_video.py --only <id> --frames <dir>`.

## Shape

```json
{ "id": "2.1", "title": {"en": "...", "zh": "..."}, "minutes": 20,
  "scenes": [ { "id": "kebab-id", "kind": "title|bullets|callout|table|code|map|flow|quiz",
                "title": {"en": "...", "zh": "..."}, "visual": { ... },
                "lines": [ {"en": "...", "zh": "...", "step": 0} ] } ] }
```

Every narration line is one subtitle and one voice clip. `step` (0-based) highlights part of the visual while the line plays. Omit `step` to show the whole visual.

| kind | visual | steps |
|---|---|---|
| title | `subtitle` (Bi), `chips` (Bi[], the lesson's objective ids and names) | one per chip |
| bullets | `items` (Bi[], at most 6, each at most about 25 words) | one per item |
| callout | `items` (Bi[]) and `"tone": "warn"`, used for exam traps | one per item |
| table | `columns` (Bi[]; the first may be empty), `rows` (Bi[][], at most 5 rows, short cells) | one per row |
| code | `lang`, `code` (at most 20 lines, at most 90 characters each), `focus` ([[firstLine, lastLine]] 1-based) | one per focus range |
| map | `diagram` (nodes and edges as in the lesson spec, x 0-1000, y 0-600, 5-9 nodes, labels at most about 40 characters), `steps` (node-id arrays to highlight in order) | one per steps entry |
| flow | `stages` ([{label, detail}], 3-8 stages; label at most 34 characters, detail one or two sentences) | one per stage |
| quiz | `q`, `options` (4 Bi), `answer` (0-3) | 0 = question, 1 = answer revealed |

## Content rules

- 14-24 scenes, 80-120 lines, 18-24 minutes of English narration (about 150 words a minute). Lines are 1-3 spoken sentences.
- Order: title, then the lesson's objectives in a logical teaching sequence (why, how it works, how to configure it, how to decide), then exam traps (callout), a worked scenario, one or two quiz scenes, and a recap.
- Use visuals that teach: every pipeline or lifecycle gets a `flow` or `map`, every "which one do I choose" gets a `table`, every API gets a `code` scene with real, current syntax. Include each lesson `courseMaps` entry and the lesson `diagram` as `map` scenes.
- Every objective id in the lesson must be taught explicitly, and the narration should say which objective it is answering.
- Narration is written for the ear: spell out symbols ("system dot ai dot dbsql", "tools slash list"), no markdown, no URLs, no parentheses-heavy text. The subtitle is the same text.
- Chinese is a full, natural rendering of the English with the same depth. Keep product, API and code names in English.
- Facts follow `docs/CONTENT-SPEC.md` source rules: verify against current Databricks documentation, teach both the exam-guide name and the current product name, and never copy Academy quiz items or slide text.
