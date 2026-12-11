# Coverage report: lesson 1.1 audiobook

49 knowledge points, 49 covered in both languages. 71 paragraphs, 8 chapters, about 4064 English words and 8612 Chinese characters (about 29 and 37 minutes).

| Point | Source | Knowledge point | Paragraphs | Status |
| --- | --- | --- | --- | --- |
| K01 | blueprint 1.1.1 | Exam objective 1.1.1: design a prompt that elicits a specifically formatted response | p005, p006 | OK |
| K02 | blueprint 1.1.2 | Exam objective 1.1.2: select model tasks to accomplish a given business requirement | p005, p006, p069 | OK |
| K03 | lesson objective | Recognise when a prompt change, not a bigger model, fixes a format problem | p004, p006, p042, p061, p062 | OK |
| K04 | video intro | Every GenAI design starts with two decisions: which task the model performs (classification, extraction, summarisation, generation, retrieval, translation, embedding) and how the prompt makes output usable by the next system | p004 | OK |
| K05 | video s0l0, flash | Six parts of a production prompt: role, task, delimited context, output spec, examples, fallback; exam options often differ by which part is missing | p028, p029, p036, p041, p058, p064 | OK |
| K06 | video s0l0, coursemap | Role / system instruction: who the model is and its hard rules, e.g. claims assistant, answer only from the provided context | p030 | OK |
| K07 | video s0l0, coursemap | Task instruction: one positive, concrete action, e.g. classify the email into exactly one of billing, technical, cancellation | p031 | OK |
| K08 | video s0l0, coursemap | Context: retrieved chunks, user profile, tool results, separated with delimiters (triple backticks, XML-style tags, headed sections) so data is not confused with instructions | p032, p057 | OK |
| K09 | video s0l0, coursemap | Output specification: exact format, fields, types, allowed values, length, language; e.g. return only JSON with keys category (string) and confidence (0 to 1), no prose | p033 | OK |
| K10 | video s0l0, flash | Few-shot examples: one to five input/output pairs showing format and edge cases; the strongest lever for format and style when instructions alone drift | p034, p044, p065 | OK |
| K11 | video s0l0, flash | Fallback behaviour: what to do when the answer is unknown or input is out of scope, e.g. return answer null | p035, p058, p066 | OK |
| K12 | video s0l1 | State the format explicitly, show an example of it, and ask for nothing else (no explanation) | p043 | OK |
| K13 | video s0l1, keypoint, flash | Structured output / JSON mode: response_format with a JSON schema on Databricks Foundation Model APIs constrains decoding to valid JSON matching the schema; more reliable than asking nicely; most reliable way to get valid JSON | p045, p046, p071, p052, p053, p059, p065 | OK |
| K14 | video s0l1 | Constrain labels to a closed list and ask for exactly one | p009, p048, p055 | OK |
| K15 | video s0l1, flash | Temperature 0 to 0.2 for extraction and classification (deterministic); higher for creative generation | p049, p053, p055, p062, p066 | OK |
| K16 | video s0l1, trap | Chain-of-thought (think step by step) only when reasoning helps; if a parser consumes the result, put reasoning in a separate field or omit it | p050, p062 | OK |
| K17 | video s0l1 | Validate output in code (parse JSON, check schema) and retry or repair on failure | p047, p052, p059, p065 | OK |
| K18 | video s0p, keypoint, check 4 | Prompt injection: keep user text inside delimiters and tell the model to treat it as data | p032, p039, p040, p064 | OK |
| K19 | video m1 | No delimiters means injection risk; no output spec means unparsable; no fallback means hallucination when context lacks the answer | p036, p041 | OK |
| K20 | coursemap m1 | Flow: prompt goes to an LLM endpoint, output validated before downstream use: parsable, grounded output | p038 | OK |
| K21 | table t1 | Format-control ladder: instruction only = low to medium reliability, drifts on long or unusual inputs; + few-shot = medium to high, shows format and edge cases; structured output with JSON schema = high, constrains decoding, needs endpoint support; validate and retry in code = safety net, use with any | p043, p044, p045, p047, p053 | OK |
| K22 | table t2 | Failure: output sometimes prose sometimes JSON -> missing output spec/examples -> explicit schema + few-shot, JSON mode via response_format | p037 | OK |
| K23 | table t2 | Failure: model follows instructions hidden in a document -> missing delimiters + context-is-data rule -> fence context, add an input guardrail for injection | p037 | OK |
| K24 | table t2 | Failure: invents answers when docs lack them -> missing fallback -> return null or I don't know | p037 | OK |
| K25 | table t2 | Failure: answers off-topic questions -> missing role/scope rule -> state the scope, add a topic guardrail at the gateway | p037 | OK |
| K26 | table t2 | Failure: tone wrong for the audience -> missing task/role detail -> name the audience and tone, show an example | p037 | OK |
| K27 | video s1l0 | The exam describes a business need and asks which task or sequence of tasks delivers it; translate the verbs in the requirement into tasks; underline the verb | p007, p008 | OK |
| K28 | video s1l0, coursemap m2 | Classification: route, tag, triage, detect sentiment, flag; one label from a fixed set; LLM with constrained prompt or a small fine-tuned classifier for high volume; ai_classify | p009, p017, p022, p027, p067 | OK |
| K29 | video s1l0 | Extraction / named-entity recognition: pull out, capture fields, populate a table; specific fields as structured output; ai_extract or Information Extraction | p010, p017, p022, p056, p067 | OK |
| K30 | video s1l0 | Summarisation: condense, brief, digest; keep key facts, specify length and audience; ai_summarize SQL AI function | p011 | OK |
| K31 | video s1l0, flash, trap | Q&A over private data (answer from our manuals): RAG, not fine-tuning, when knowledge changes or must be cited | p012, p022, p027, p057, p063, p067 | OK |
| K32 | video s1l0 | Generation / rewriting: draft, compose, rephrase, translate; tone and style controls; ai_translate in SQL | p013, p022 | OK |
| K33 | video s1l0, flash, check q1 | Embedding / semantic similarity: find similar, deduplicate, recommend related; embedding model + vector search; no generative model | p014, p017, p023, p024, p027, p063, p067 | OK |
| K34 | video s1l0, flash, trap | Text-to-SQL / data Q&A: ask questions of sales tables -> a Genie space, not RAG over table dumps / CSV exports | p015, p027, p063, p067 | OK |
| K35 | video s1l1 | Tool use / agents: look up and then act, book, update the record -> an LLM that calls tools | p016 | OK |
| K36 | video s1p | Requirements combine tasks: read support emails, route, draft reply citing KB = classification, then retrieval, then generation | p018 | OK |
| K37 | video s1p, keypoint | Pick the simplest task that meets the requirement: a label does not need a 70B chat model writing paragraphs; similar products need no generation | p019, p026, p027, p068 | OK |
| K38 | video s1p | Check constraints: batch vs real time (ai_query in a job vs a serving endpoint), latency, cost per call, explainability, grounding with citations | p020 | OK |
| K39 | keypoint, flash | SQL AI functions for batch tasks: ai_classify, ai_extract, ai_summarize, ai_translate, ai_query | p020, p068 | OK |
| K40 | table t0 | Verb table: route/triage/tag -> classification -> ai_classify or constrained prompt; capture fields -> extraction -> ai_extract / Information Extraction; answer from documents with citations -> RAG -> AI Search + agent or Knowledge Assistant; find similar -> embedding + similarity search -> embedding endpoint + AI Search; questions of sales tables -> text-to-SQL -> Genie space | p021 | OK |
| K41 | map m0 | Flow: requirement -> verbs to tasks (classify, extract, retrieve, generate) -> classify with ai_classify, extract with ai_extract to Delta, retrieve with AI Search, generate with an LLM on Model Serving -> prompt with role, task, delimited context, schema, examples, fallback -> validated JSON output via response_format | p054, p056, p057, p060 | OK |
| K42 | scenario | Riverbend Water: 8,000 emails/day; tag billing, outage, leak, other; capture account number into a table; draft reply citing published service policy; ticketing system accepts only JSON | p001, p002, p003, p022, p054, p059 | OK |
| K43 | scenario walkthrough | Solution: classify with closed labels at temperature 0 as a JSON field; extract account number with a schema in batch with ai_extract to Delta; retrieve policy in AI Search, generate draft with chunks in delimiters; prompt with role, task, output schema, two few-shot examples, fallback when no policy applies; response_format JSON schema + validation before writing to ticketing | p055, p056, p057, p058, p059 | OK |
| K44 | check 3 | 200,000 emails/day into five queues cheaply: classification with closed label list (ai_classify or small model) in batch; not RAG, not a 400B chat model, not summarise and route by hand | p025, p026 | OK |
| K45 | check q0 | JSON wrapped in prose breaks parser: best first fix is structured output with JSON schema and validate in code; not larger model, not higher temperature, not fine-tuning on JSON | p003, p042, p051, p052 | OK |
| K46 | trap | Trap: placing user input directly next to instructions with no delimiters | p039, p040, p062 | OK |
| K47 | match | Definitions: few-shot prompting = example input/output pairs in the prompt; delimiter = marker separating data from instructions; structured output = decoding constrained to a JSON schema; embedding = vector representation for similarity search; temperature = sampling randomness, low for deterministic tasks | p014, p017, p049 | OK |
| K48 | 5857 L1 lecture | Context engineering: designing the entire information environment a model receives at inference time (question plus supporting data, instructions, history, constraints); broader than prompt engineering; a model lacking real data fabricates plausible facts (hallucination) | p070 | OK |
| K49 | 5856 L4 lecture | Structured outputs let code read an agent's classification and decide the next step, such as routing a task to the right agent | p071 | OK |

## Check results

- All checks passed: every point tagged and its key terms spoken in EN and ZH; no screen-pointing phrases; no symbols the voice misreads; every quiz reads all four options before its pause; EN and ZH paragraphs pair one to one.
