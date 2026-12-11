# Coverage report: lesson 2.2 audiobook

35 knowledge points, 35 covered in both languages. 54 paragraphs, 10 chapters, about 3248 English words and 7698 Chinese characters (about 23 and 33 minutes).

| Point | Source | Knowledge point | Paragraphs | Status |
| --- | --- | --- | --- | --- |
| K01 | blueprint 2.2.1 | Objective 2.2.1: apply a chunking strategy for a given document structure and model constraints | p001, p004 | OK |
| K02 | blueprint 2.2.2 | Objective 2.2.2: define operations and sequence to write given chunked text into Delta Lake tables in Unity Catalog | p001, p004, p019 | OK |
| K03 | blueprint 2.2.3 | Objective 2.2.3: design retrieval systems using advanced chunking strategies | p001, p004, p033 | OK |
| K04 | lesson s1, 5857 | A chunk is the unit embedded, retrieved and pasted into the prompt; small chunks precise but lose context; large chunks carry context but blur the embedding (one vector many topics) and use the context window | p003, p005, p006, p049 | OK |
| K05 | lesson s1, 5857 | Fixed-size by characters or tokens with 10 to 20 percent overlap so boundary sentences appear whole; simple, ignores structure | p007, p050 | OK |
| K06 | lesson s1 | Recursive character splitting (LangChain RecursiveCharacterTextSplitter) tries paragraphs, lines, sentences, words; strong default for prose | p008, p050 | OK |
| K07 | lesson s1 | Sentence or paragraph based chunking keeps natural units, good for FAQs and short articles | p009 | OK |
| K08 | lesson s1 | Structure-aware chunking on Markdown or HTML headers, sections or parsed elements, keeps section title with each chunk, tables and code blocks whole; best for manuals, policies, contracts; needs reliable parsing | p010, p043, p050 | OK |
| K09 | lesson s1 | Semantic chunking embeds sentences and starts a new chunk where meaning shifts; better boundaries, more compute | p011 | OK |
| K10 | lesson s1, 5857 | Chunks must fit embedding model max input or overflow is silently truncated; bge-large-en 512 tokens, gte-large-en 8,192; measure tokens with the tokenizer not characters | p002, p014, p017, p018, p045, p049 | OK |
| K11 | lesson s1 | Top k times chunk size must fit the LLM context window with instructions, history and answer; match size to question type; choose by evaluation (recall at k, answer quality) on the eval set | p015, p016, p047 | OK |
| K12 | 5857 L2 | Lost in the middle: LLMs overlook details buried deep in long contexts, so prefer focused chunks; huge chunks risk truncation | p006 | OK |
| K13 | 5857 L2, lab | ai_prep_search uses AI models to split at semantic boundaries without a character count; returns chunk to embed, chunk to retrieve, chunk id, chunk position; pass the full parsed VARIANT per document, not a flattened table; explode prepped document contents for one row per chunk | p012 | OK |
| K14 | 5857 L2, lab | chunk to embed is context-enriched (Title House Rules, Section Pets) answering what is this chunk about; chunk to retrieve is raw text the LLM reads; prepending headers there wastes tokens and adds formatting noise; optimize findability when embedding, readability when retrieving | p013, p048, p053 | OK |
| K15 | lesson s2 | Pipeline start: read binary files from a UC volume with read files or spark read binaryFile, often incrementally with Auto Loader or Lakeflow; parse and write parsed docs keyed by document id with metadata; chunk with a UDF (often pandas UDF returning an array) and explode to one row per chunk | p019, p020, p051 | OK |
| K16 | lesson s2, lab | Add a unique stable primary key per chunk (hash of doc id plus chunk index; lab uses uuid) and metadata columns (doc id, source URL, section title, page) for filters and citations | p021, p046 | OK |
| K17 | lesson s2, lab | Write to a managed Delta table in UC with a three-level name using saveAsTable or MERGE so changed docs replace old chunks; lab writes overwrite with overwriteSchema or mergeSchema | p022, p030, p031, p052 | OK |
| K18 | lesson s2, 5857 | Enable Change Data Feed with ALTER TABLE SET TBLPROPERTIES delta enableChangeDataFeed true, or at creation; required for Delta Sync on standard endpoints; records only the diff with change type, commit version, commit timestamp; storage-optimized endpoints partially rebuild | p023, p028, p029, p051 | OK |
| K19 | lesson s2, 5857 | Create Delta Sync index on an AI Search endpoint: endpoint name, source table name, three-level index name, primary key, embedding source column (chunk text alias), embedding model endpoint such as gte-large-en for managed embeddings or a precomputed column for self-managed, columns to sync including retrieval text and metadata; creation reads table, computes embeddings, builds ANN index, stores synced columns | p024, p051 | OK |
| K20 | 5857 L2, lab | TRIGGERED syncs on index sync or UI, suits batch, used in lab; CONTINUOUS syncs automatically near real time at more compute | p025 | OK |
| K21 | lesson s2 | Distinguishing details: unique stable key; source must be Delta in UC not CSV or Hive metastore; CDF before sync; call sync after each write for triggered; store raw text to display and cite; grant read to the agent identity | p026 | OK |
| K22 | 5857 L3 | CDF makes cost follow change volume; only changed docs re-parsed, re-chunked, re-embedded; insert-only sync is the hidden failure mode where a retracted policy stays and is cited; delete or update postimage events remove or replace chunks; Lakebase CDF streams Postgres changes into Delta in about 15 seconds | p027, p030, p052 | OK |
| K23 | lesson s3 | Parent-document (small-to-big) retrieval: index 200-token children for matching, return the 1,500-token parent via parent id | p033, p040, p041, p053 | OK |
| K24 | lesson s3 | Sentence-window retrieval embeds single sentences and returns each hit with N sentences before and after | p034 | OK |
| K25 | lesson s3 | Hierarchical chunking at summary, section and paragraph levels; search in order or route broad questions to summaries | p034 | OK |
| K26 | lesson s3 | Multi-vector or summary indexing: index an LLM summary or hypothetical questions and return the original chunk; helps when user wording differs | p035 | OK |
| K27 | lesson s3 | Contextual chunk headers prepend title and section path (Employee Handbook, Leave, Parental leave) so 16 weeks chunk matches parental leave; contextual retrieval has an LLM write a one-sentence context | p036, p044, p053 | OK |
| K28 | lesson s3 | Metadata enrichment: product, region, version, date, access group columns filtered at query time | p037, p044 | OK |
| K29 | lesson s3 | Table and code-aware chunking keeps each table or code block whole with caption; optionally index a description of the table | p037, p043 | OK |
| K30 | lesson s3 | Hybrid search catches exact identifiers and re-rankers reorder candidates; they complement chunking (lesson 2.3) | p038, p054 | OK |
| K31 | lesson s3, table | Exam pattern: right passage but missing context means parent or window; wrong product means metadata filters; chunk says it with no subject means contextual headers; text after token 512 never found means smaller chunks or longer-context embedding model; confirm with metrics | p018, p039 | OK |
| K32 | 5857 quiz | KA file-table source must be a streaming table or CDF-enabled with content column and metadata struct; an existing index attached to KA must use a supported Databricks embedding model such as gte-large-en | p032 | OK |
| K33 | lesson case | Benefits handbook case: 300 pages, tables, Q and A boxes, 2,000-character fixed chunks exceed 512 tokens for bge; switch to header-aware from parsed elements keeping tables whole; 250-token children with parent id; prepend handbook section path and plan and year metadata; MERGE into CDF table, sync, compare recall at 5 | p002, p042, p043, p044 | OK |
| K34 | lesson traps | Traps: chunks over embedding limit; Delta Sync without CDF; non-unique or unstable key like chunk text or row number; appending updated docs without removing old chunks; size by intuition; splitting tables row by row; top k and size overflowing context; swapping embed and retrieve columns | p031, p045, p046, p047, p048 | OK |
| K35 | lesson quiz | Quizzes: sync fails after write, enable CDF; answer omits following conditions, parent-document; 1,500-token chunks with bge, truncated; stale duplicates after re-parse, MERGE on doc id and chunk id; deleted policy still cited, CDF missing | p017, p018, p028, p029, p030, p031, p040, p041 | OK |

## Check results

- All checks passed: every point tagged and its key terms spoken in EN and ZH; no screen-pointing phrases; no symbols the voice misreads; every quiz reads all four options before its pause; EN and ZH paragraphs pair one to one.
