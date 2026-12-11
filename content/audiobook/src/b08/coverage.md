# Coverage report: lesson b08 audiobook

22 knowledge points, 22 covered in both languages. 46 paragraphs, 11 chapters, about 2304 English words and 6418 Chinese characters (about 16 and 28 minutes).

| Point | Source | Knowledge point | Paragraphs | Status |
| --- | --- | --- | --- | --- |
| K01 | b08 | App switcher grid icon top right: Analytics and AI (builders), Genie One (business users), Lakebase Postgres (app devs, OLTP), Databricks Apps (web apps and agents), Lakewatch (security, agentic SIEM); same account, UC and identity | p001, p003, p004, p041, p046 | OK |
| K02 | b08 | Renames: Analytics and AI was Lakehouse in switcher until May 21 2026 (same release renamed sidebar SQL to Lakehouse); Genie One was Databricks One June 2025, Genie April 2026, Genie One June 16 2026 | p005, p040, p042 | OK |
| K03 | b08 | Switching apps does not switch data: same UC table everywhere | p006, p038, p041 | OK |
| K04 | b08 | Genie One: chat box to Genie Agents with routing to right agent (late 2026), shared dashboards and apps by domain, Genie Ontology, mobile, Slack and Teams | p007 | OK |
| K05 | b08 | Consumer access entitlement users see only Genie One; analysts build in Analytics and AI, business users consume in Genie One | p008, p009, p010, p037, p042 | OK |
| K06 | b08 | OLTP vs OLAP: analytical big scans vs operational many tiny reads writes, millisecond latency, transactions; classic separate Postgres plus ETL both ways | p011, p017, p018, p038 | OK |
| K07 | b08 | Lakebase origin: Databricks acquired Neon 2025, public preview June 2025; real Postgres 17, any driver ORM, PostGIS, pgvector | p012, p043 | OK |
| K08 | b08 | Serverless separated storage and compute: autoscale, scale to zero, wake on connection; branching copy-on-write; Databricks OAuth identity, grants map to users groups service principals | p013, p024, p025, p043 | OK |
| K09 | b08 | Lakehouse integration: synced tables copy UC Delta into Postgres (reverse ETL); register Lakebase database as UC catalog for SQL and lineage; changes flow back to Delta | p014, p017, p018, p035, p043 | OK |
| K10 | b08 | Provisioned instances to Autoscaling projects March-July 2026: project, branch, compute; CU sizing 1 CU about 2 GB RAM; instances migrated; page called Database Projects | p015, p034, p044 | OK |
| K11 | b08 | Uses: agent memory and state, application data, online feature stores, geospatial lookups | p016 | OK |
| K12 | b08 | User's projects: NFS Aviation PostGIS, ofac, agent-orchestrator-dev-lakebase, agent-orchestrator-lakebase, mht-orchestrator-yva-1006, Managed by Content Search | p019 | OK |
| K13 | b08 | Hierarchy: project (region, version, owner, permissions, billing tag), branch (default production main; dev; reset from parent; point-in-time restore), compute endpoint (min max CU, idle timeout, read-write plus read replicas), database schema table | p020, p021, p034, p044 | OK |
| K14 | b08 | Reading names: two projects dev prod split vs newer one project with dev branch; Managed by Content Search look don't change; cost hygiene shorten idle timeout, delete old branches | p022, p023, p024, p025, p039 | OK |
| K15 | b08 | Databricks Apps: serverless hosting; Python (Streamlit, Dash, Gradio, Flask, FastAPI) and Node (React, Next.js); templates; app.yaml | p026 | OK |
| K16 | b08 | App resources: SQL warehouse, serving endpoint, Genie Agent, Lakebase, secrets, jobs, volumes as environment variables, no keys in code | p027, p036 | OK |
| K17 | b08 | App authorization (service principal, everyone sees what app sees) vs on-behalf-of-user (row filters per person); CAN USE; deploy via UI, Git, CLI, bundle; billed while running; Agent Runtime DurableAgentServer for agents as apps Oct 2026; typical shape | p028, p029, p030, p036, p039, p045 | OK |
| K18 | b08 | Lakewatch launched March 24 2026 Beta, agentic SIEM; logs as Delta at storage prices vs per-ingest SIEMs | p031 | OK |
| K19 | b08 | Lakewatch pages: data sources, parsers, detections (SQL or Python, prebuilt, MITRE ATT&CK coverage), alerts, AI investigations; pattern ingest govern analyze act; system.access.audit first source | p032, p033, p037, p045 | OK |
| K20 | b08 scenario | Gate-agent app: Lakebase project gate-ops PG17 production and dev branches 0.5-4 CU; synced table delay_predictions; crew_notes table, register as UC catalog; React app with Lakebase and Genie, on-behalf-of-user; bundle, CAN USE gate-agents; Genie One managers; Lakewatch audit | p002, p034, p035, p036, p037 | OK |
| K21 | b08 | Traps | p038, p039, p040 | OK |
| K22 | b08 | Quizzes | p009, p010, p017, p018, p024, p025 | OK |

## Check results

- All checks passed: every point tagged and its key terms spoken in EN and ZH; no screen-pointing phrases; no symbols the voice misreads; every quiz reads all four options before its pause; EN and ZH paragraphs pair one to one.
