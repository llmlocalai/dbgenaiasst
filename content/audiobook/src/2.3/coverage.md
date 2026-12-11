# Coverage report: lesson 2.3 audiobook

26 knowledge points, 26 covered in both languages. 44 paragraphs, 8 chapters, about 2467 English words and 5630 Chinese characters (about 18 and 24 minutes).

| Point | Source | Knowledge point | Paragraphs | Status |
| --- | --- | --- | --- | --- |
| K01 | blueprint 2.3.1 | Objective 2.3.1: use tools and metrics to evaluate retrieval performance | p001, p004 | OK |
| K02 | blueprint 2.3.2 | Objective 2.3.2: explain the role of re-ranking in the information retrieval process | p001, p004, p044 | OK |
| K03 | lesson s1 | A RAG failure comes from the retriever missing evidence or the generator misusing it; evaluate them separately to fix the right stage | p003, p005, p035, p039 | OK |
| K04 | lesson s1 | Ranking metrics need an evaluation set of questions with ground-truth ids of chunks or documents containing the answer; compare the retriever's top k with expected ids | p006, p014, p040 | OK |
| K05 | lesson s1 | Precision at k: fraction of the k retrieved chunks that are relevant; low precision means noise in the prompt | p007, p008, p040 | OK |
| K06 | lesson s1 | Recall at k: fraction of all relevant chunks that appear in the top k; low recall means evidence never reaches the LLM; usually the most important RAG retrieval metric | p007, p008, p039 | OK |
| K07 | lesson s1 | Hit rate at k: share of questions with at least one relevant chunk in the top k | p009 | OK |
| K08 | lesson s1 | MRR: average of one over the rank of the first relevant chunk; rewards putting the right chunk first | p009, p040 | OK |
| K09 | lesson s1 | NDCG at k: rank-weighted score handling graded relevance, rewards relevant chunks near the top | p009 | OK |
| K10 | lesson s1 | MLflow evaluates a retriever with built-in retrieval metrics precision at k, recall at k, ndcg at k given expected document ids; RETRIEVER spans in traces record which chunks were returned | p010 | OK |
| K11 | lesson s1, 5857 | mlflow genai evaluate retrieval judges read the trace: RetrievalRelevance per chunk, no ground truth; RetrievalSufficiency needs expected facts or response; RetrievalGroundedness checks the answer is supported by chunks (generator) | p011, p013, p014, p036, p041 | OK |
| K12 | lesson s1 | Diagnose: low recall points to chunking, embedding model, missing sources or over-restrictive filters; good recall but poor MRR points to ranking, add hybrid or re-ranker; good retrieval but unsupported answers points to prompt or LLM; compare variants on the same eval set tracked as MLflow runs | p012, p029, p031, p037, p042 | OK |
| K13 | lesson s2 | Vector search is a bi-encoder: query and chunk embedded separately, fast but loses subtle relationships; a re-ranker is usually a cross-encoder reading query and chunk together, more accurate per pair but too slow for millions | p019, p038, p043 | OK |
| K14 | lesson s2 | Two-stage retrieval: recall stage returns a generous candidate set such as top 50; precision stage re-ranks and keeps the best few such as top 5 for the prompt | p020, p026, p027, p036, p043 | OK |
| K15 | lesson s2 | Benefits: better precision and MRR, fewer irrelevant chunks, fewer tokens, lower cost, better use of small context; costs: tens to hundreds of milliseconds, compute, one more component to monitor; cannot recover chunks never retrieved, fixes ordering not recall | p021, p027, p028, p029, p042 | OK |
| K16 | lesson s2, 5857 | AI Search built-in reranker with columns to rerank (text, title) in the similarity search call, about 10 percent quality gain at sub-second latency; only in AI Search, as hybrid plus reranker; alternatives a cross-encoder on Model Serving or an LLM ranking candidates | p022, p032, p043 | OK |
| K17 | lesson s2 | Hybrid search with query type HYBRID combines keyword and vector scores; helps exact identifiers like part numbers reach the candidate set; complementary to re-ranking | p018, p032 | OK |
| K18 | lesson s2 | Add re-ranking when recall at 50 is good but the right chunk is often outside top 5, prompts fill with marginal chunks, or k must be cut to save tokens; confirm with MRR, precision at k and answer correctness before and after | p023 | OK |
| K19 | 5857 L3 | Vector search finds the stored embeddings most semantically similar, closest by cosine or other distance, returning ranked chunks; matches with zero shared words (laptop won't power on vs machine is dead); embeddings store meaning as position in hundreds or thousands of dimensions; AI Search scores L2 distance as one over one plus distance squared, same ranking as cosine on normalized vectors; exact nearest-neighbor compares every row, too slow, so ANN | p015, p016 | OK |
| K20 | 5857 L1, appendix | Keyword BM25 search ranks exact-term matches, best for names, codes, SKUs, error strings; score combines term frequency, inverse document frequency (rare terms weigh more) and length normalization | p017, p033, p034 | OK |
| K21 | 5857 L3 | Hybrid merges vector and BM25 lists with Reciprocal Rank Fusion: results ranked well by either surface, ranked well by both rise; strong default when queries mix intent with specific terms | p018, p033, p043 | OK |
| K22 | 5857 L1 | Course pipeline stage search and rank: vector search, rerank, evidence set; feedback loop uses traces, LLM judges and human feedback to tune retrieval | p024 | OK |
| K23 | ebook | Hawaiian Electric uses Agent Bricks for a regulatory assistant over more than 60,000 documents; Franklin Templeton turns days of fund analysis into seconds | p025 | OK |
| K24 | lesson case | Aerospace parts assistant: 62 percent correct; 300 questions with expected ids; recall at 50 0.93, recall at 5 0.58, MRR 0.41; part numbers like AX-7731-B; ranking problem; hybrid on, reranker over top 50 keeping 5 on title and text; re-run same 300 questions tracking recall at 5, MRR, correctness, p95 latency as MLflow runs | p002, p030, p031, p032 | OK |
| K25 | lesson traps | Traps: judging retrieval only by final answers; re-ranker for low recall; RetrievalSufficiency without expected facts; re-ranking only the top 5; ignoring latency; comparing variants on different question sets; optimizing precision while recall collapses | p035, p036, p037 | OK |
| K26 | lesson quiz | Quizzes: recall at 50 0.95 but at 5 0.55 means re-rank top 50 keep 5; recall at 50 0.40 re-ranker least helpful; no labels use RetrievalRelevance; cross-encoder too slow for whole index; error code E-4012 needs hybrid | p013, p014, p026, p027, p028, p029, p033, p034, p038 | OK |

## Check results

- All checks passed: every point tagged and its key terms spoken in EN and ZH; no screen-pointing phrases; no symbols the voice misreads; every quiz reads all four options before its pause; EN and ZH paragraphs pair one to one.
