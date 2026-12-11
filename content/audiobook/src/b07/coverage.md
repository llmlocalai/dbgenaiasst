# Coverage report: lesson b07 audiobook

22 knowledge points, 22 covered in both languages. 52 paragraphs, 13 chapters, about 2816 English words and 7576 Chinese characters (about 20 and 33 minutes).

| Point | Source | Knowledge point | Paragraphs | Status |
| --- | --- | --- | --- | --- |
| K01 | b07 | AI/ML sidebar group: Playground, Agents, AI Gateway, Experiments, Features, Models, Serving, plus AI Search in Catalog and AI Functions in SQL; one assembly line; all governed by Unity Catalog | p001, p003, p004, p005, p047, p052 | OK |
| K02 | b07 | Two paths: classic ML Features to Experiments to Models to Serving; GenAI Playground to Agents to Experiments to Models to Serving with gateway in front of every LLM call | p006 | OK |
| K03 | b07 | Playground: chat with Foundation Model APIs, external models, own endpoints and agents; compare 2-3 side by side; system prompt, temperature, max tokens; tools (UC functions, AI Search, Genie Agents, MCP) traced; export to code or agent; nothing versioned or evaluated | p007, p008, p009, p041, p046 | OK |
| K04 | b07 | Agent definition: LLM that reasons, calls tools, keeps memory; Agents page | p010 | OK |
| K05 | b07 | Agent Bricks declarative: Information Extraction, Custom LLM, Knowledge Assistant, Supervisor Agent (Multi-Agent Supervisor until Feb 2026); KA and Supervisor legacy Oct 2026; Genie Agents and Agent Bricks CLI recommended | p011, p012, p015, p048 | OK |
| K06 | b07 | Code agents (Agent Framework): any library (LangGraph, OpenAI Agents SDK, DSPy), MLflow ResponsesAgent, tools from UC functions and MCP servers (managed, external, own), Lakebase memory; deploy to Model Serving via agents.deploy or as Databricks App with Agent Runtime DurableAgentServer (Oct 2026) | p013, p014, p015, p016, p048 | OK |
| K07 | b07 | Gateway name history: Mosaic AI Gateway 2024, AI Gateway June 2025, Unity AI Gateway then Unity Gateway announced April 2026, GA August 4 2026; sidebar may still say AI Gateway | p017, p049 | OK |
| K08 | b07 | Unity Gateway governs model services (hosted and external; Smart Routing, fallbacks, load balancing), MCP services, coding agents (Claude Code, Cursor, Codex), skills, permissions EXECUTE, rate limits, budgets, guardrails (PII, safety, prompt injection), usage and inference tables; UC governs data, Unity Gateway governs AI traffic | p018, p019, p043, p049 | OK |
| K09 | b07 | Experiments = managed MLflow: runs for classic ML log params, metrics, artifacts, model; compare runs | p020 | OK |
| K10 | b07 | MLflow 3 traces: tree of spans with prompt, retrieval, tool calls, tokens, latency, cost from dev, Playground, production | p021, p050 | OK |
| K11 | b07 | Evaluation: evaluation dataset with LLM judges/scorers (correctness, groundedness, relevance, safety, guidelines, custom); labeling sessions and Review App; Prompt Registry; logged models; production monitoring on live sample | p014, p022, p023, p042, p050 | OK |
| K12 | b07 | Experiments are workspace objects not UC securables, models registered to UC; MLflow run is not sidebar Runs | p024, p044 | OK |
| K13 | b07 | Features = Feature Engineering in UC: feature table is UC Delta table with primary key (and timestamp key); Feature Views GA Oct 2026; training sets with point-in-time correctness | p025, p026, p039, p051 | OK |
| K14 | b07 | Online stores on Lakebase replaced third-party online tables; feature serving endpoints; automatic feature lookup at serving (send only customer id); Workspace Feature Store legacy; GenAI agents rarely need Features | p027, p028 | OK |
| K15 | b07 | Models in UC (Workspace Model Registry legacy): three-level name; versions linked to run, code, data lineage, evaluation | p029 | OK |
| K16 | b07 | Aliases replace stages: champion and challenger; endpoints load models at champion; promotion = move alias; permissions EXECUTE APPLY TAG MANAGE; share via OpenSharing; agents registered as models; deployment jobs automate evaluate approve deploy; Experiments hold attempts, Models hold winners | p030, p031, p032, p033, p040, p045, p050 | OK |
| K17 | b07 | Serving: serverless REST endpoints scaling to zero; custom models CPU GPU; Foundation Model APIs pay-per-token vs provisioned throughput; external models via gateway | p034, p040, p051 | OK |
| K18 | b07 | Endpoint features: traffic splitting 90/10, A/B tests, inference tables, route optimization; called from apps, notebooks, SQL ai_query, dashboards, agents; endpoint is API, App is UI | p035, p046 | OK |
| K19 | b07 | AI Search (Vector Search until June 1 2026): endpoint plus indexes in Catalog; Delta Sync index (managed embeddings) vs Direct Access; hybrid search, filters, reranking; called as tool | p036, p037, p038, p041, p045, p051 | OK |
| K20 | b07 scenario | Flight-delay helper: feature table prod.aviation.flight_features, train, register delay_predictor v3 champion, endpoint; manuals chunks, AI Search index, Playground prototype, code agent, 50-question eval, judges, register, deploy; Unity Gateway budget, PII guardrails, inference tables, production monitoring | p002, p039, p040, p041, p042, p043 | OK |
| K21 | b07 | Traps | p044, p045, p046 | OK |
| K22 | b07 | Quizzes | p015, p016, p032, p033, p037, p038 | OK |

## Check results

- All checks passed: every point tagged and its key terms spoken in EN and ZH; no screen-pointing phrases; no symbols the voice misreads; every quiz reads all four options before its pause; EN and ZH paragraphs pair one to one.
