# Coverage report: lesson b09 audiobook

18 knowledge points, 18 covered in both languages. 46 paragraphs, 13 chapters, about 2355 English words and 6477 Chinese characters (about 17 and 28 minutes).

| Point | Source | Knowledge point | Paragraphs | Status |
| --- | --- | --- | --- | --- |
| K01 | b09 | Five-step skeleton: land (Data Ingestion, Marketplace, OpenSharing), govern (Catalog), transform (Jobs and Pipelines, Visual Data Prep, medallion), use (SQL, dashboards, Genie, alerts; Experiments, Features, Models, Agents, Serving; Lakebase, Apps), operate (jobs, Runs, Query History, system tables, gateway, bundles); compute underneath, UC checks permissions | p001, p003, p004, p005, p041 | OK |
| K02 | b09 | Journey 1 setup: daily on-time CSV by email; schema ops.flights, volume landing; SFTP or SharePoint connector or upload; pipeline Auto Loader bronze_ontime, expectations, silver_ontime, gold_daily | p006, p007 | OK |
| K03 | b09 | Journey 1 use: metric view ontime_metrics, grant SELECT to ops-readers; SQL Editor trusted queries; AI/BI dashboard Monday email; Genie Agent; alert task on-time under 70% to Slack; job with file-arrival trigger; Runs and Query History; leadership in Genie One | p008, p009, p010, p011, p042 | OK |
| K04 | b09 | Journey 2 ML: schema ml.delay; feature table flight_features with Feature View; serverless notebook point-in-time training set; scikit-learn, XGBoost or AutoML | p012, p013 | OK |
| K05 | b09 | Journey 2: Experiments compare AUC; register delay_predictor, champion; serving looks up online features from Lakebase; weekly retraining job, deployment job moves champion only if better; monitoring drift with inference tables and alerts; batch alternative ai_query or job writing predictions table | p014, p015, p043 | OK |
| K06 | b09 | Journey 3 RAG: volume kb.manuals.raw from SharePoint connector; pipeline ai_parse_document to chunks table with Change Data Feed; AI Search Delta Sync index managed embeddings endpoint kb-search; Playground prototype; Genie Agent with documents shortcut | p016, p017 | OK |
| K07 | b09 | Journey 3: code agent ResponsesAgent with retriever plus UC function tool for flight status; 50 crew questions with judges correctness groundedness safety; register crew_helper, deploy or App on Agent Runtime; Unity Gateway budget PII guardrail inference tables; production monitoring and Review App | p018, p019, p020, p021, p044 | OK |
| K08 | b09 | Journey 4 app: Lakebase gate-ops production and dev; synced tables predictions and gold_daily; crew_notes, register catalog gate_ops_pg; React app with Lakebase, crew_helper endpoint, SQL warehouse, on-behalf-of-user chat; one bundle CI dev then prod; Lakewatch | p022, p023, p024, p040, p045 | OK |
| K09 | b09 | Each journey reuses earlier ones: gold tables feed model, predictions feed app, agent in app; reuse is the point of one platform | p002, p025, p039, p046 | OK |
| K10 | b09 | Operate: system tables (billing.usage, access.audit, lakeflow, query.history, serving); build cost dashboard | p026, p045 | OK |
| K11 | b09 | Tags and budget policies (team=ops), serverless budget policies; Runs and Query History daily screens; bundles (renamed March 2026) with Git folders and CI; data quality monitoring | p027 | OK |
| K12 | b09 | Healthy setup: one workspace per environment on same metastore, catalogs per environment (dev_ops, prod_ops) or domain, service principals run production jobs | p028, p029, p030 | OK |
| K13 | b09 | Troubleshooting: nightly data missing to Runs failed task, event log, repair; dashboard slow to Query History profile, warehouse size, materialize; permission denied to Catalog permissions, USE CATALOG USE SCHEMA SELECT; agent wrong to traces evaluate; bill jumped to billing usage by tag, budget policy, auto-stop | p021, p031, p032 | OK |
| K14 | b09 | Decision guide part 1: Auto Loader for arriving files; Lakeflow Connect for SaaS or DB; pipeline plus job not all-purpose cluster; Visual Data Prep for non-coders; dashboard for known questions; Genie for unknown follow-ups; alerts or data quality monitoring | p033, p034 | OK |
| K15 | b09 | Decision guide part 2: Experiments and Models not model_final_v3 files; AI Search plus agent or Genie with docs, not pasting PDFs; Unity Gateway not keys in code; Lakebase for fast app reads; Apps for UI; OpenSharing or Clean Rooms for partners; bundles not clicking in prod | p035, p040 | OK |
| K16 | b09 scenario | First real project plan: week 1 catalog prod_ops, bronze silver gold schemas, volume, grants; week 2 pipeline Auto Loader expectations, job file arrival, Runs; week 3 metric view, dashboard, Genie benchmarks, alert task; week 4 bundle in Git; next quarter feature table, experiment, model, endpoint, synced table for app | p036, p037, p038 | OK |
| K17 | b09 | Traps | p039, p040 | OK |
| K18 | b09 | Quizzes | p010, p011, p020, p021, p029, p030 | OK |

## Check results

- All checks passed: every point tagged and its key terms spoken in EN and ZH; no screen-pointing phrases; no symbols the voice misreads; every quiz reads all four options before its pause; EN and ZH paragraphs pair one to one.
