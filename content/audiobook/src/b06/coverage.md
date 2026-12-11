# Coverage report: lesson b06 audiobook

20 knowledge points, 20 covered in both languages. 48 paragraphs, 12 chapters, about 2668 English words and 6360 Chinese characters (about 19 and 28 minutes).

| Point | Source | Knowledge point | Paragraphs | Status |
| --- | --- | --- | --- | --- |
| K01 | b06 | Lakehouse sidebar group (called SQL until May 2026) holds SQL Editor, Queries, Query History, SQL Warehouses, Dashboards, Genie Agents, Alerts; app switcher Analytics and AI | p001, p003, p048 | OK |
| K02 | b06 | SQL Editor: tabs, schema browser, parameters like :start_date, warehouse picker, default warehouse, Genie Code help | p004, p043 | OK |
| K03 | b06 | Queries: saved queries are workspace objects reused by dashboards, alerts, Genie trusted SQL and SQL tasks in jobs | p005, p043 | OK |
| K04 | b06 | SQL extras: MERGE, VERSION AS OF time travel, read_files, ai_query and AI Functions (ai_extract, ai_classify, ai_parse_document, ai_forecast, ai_search), SQL scripting, BEGIN ATOMIC multi-statement transactions, MEASURE | p006, p007 | OK |
| K05 | b06 | Query History lists every SQL statement from every source (editor, dashboards, alerts, Genie, serverless notebooks, JDBC/ODBC, Excel) with status, duration, user, warehouse, rows, source, query tags (GA Sept 2026) | p008, p011, p040, p044 | OK |
| K06 | b06 | Query profile operator graph explains slow queries: scans, skewed joins, spill | p009 | OK |
| K07 | b06 | system.query.history GA Sept 2026; query text masked by default since Aug 2026 except account admins and databricks_pii_access group; Query History is not Runs | p010, p011, p012, p041, p044 | OK |
| K08 | b06 | AI/BI dashboards: formerly Lakeview (2023), renamed 2024, legacy dashboards retired | p013 | OK |
| K09 | b06 | Dashboard parts: Data tab datasets (queries, tables, metric views, parameters, materialized for speed), Canvas widgets with Genie Code drafting charts, Publish with schedules and email or Slack snapshots | p014 | OK |
| K10 | b06 | Embed credentials (default): viewers see the publisher's view, no grants needed; not embedding: each viewer queries with own permissions so row filters apply; share with account users outside workspace, embed in sites, linked Genie chat | p015, p016, p017, p018, p037, p041, p045 | OK |
| K11 | b06 | Alerts = scheduled query + condition + notifications (email, Slack, Teams, PagerDuty, webhooks, templates, back to OK); rebuilt and GA May 2026; SQL alert task in jobs; history in system.alert tables | p019, p021, p039, p046 | OK |
| K12 | b06 | Example Air Carrier MCP probe alert with failures greater than zero; compare alerts vs data quality monitoring vs job notifications | p020, p022 | OK |
| K13 | b06 | Genie Agents (Genie spaces until July 2026): curated data under about 25 tables or metric views, instructions (on-time means arrival delay under 15 minutes; fiscal year starts October), trusted assets (example SQL, certified functions), benchmarks | p023, p024, p029, p030, p038, p042, p046 | OK |
| K14 | b06 | Late 2026 Genie: documents and files, multi-step reasoning, subagents, actions, Genie Ontology; runs on a SQL warehouse as the asking user and shows its SQL | p025, p026, p042 | OK |
| K15 | b06 | Where users meet Genie: workspace, dashboard Genie button, Genie One, Slack and Teams, Genie API or MCP server, mobile; dashboard answers predicted questions, Genie answers follow-ups | p016, p027, p028, p038 | OK |
| K16 | b06 | Metric views: YAML UC object with measures and dimensions, MEASURE() query; one definition used by dashboards, Genie, editor, Power BI (semantic models GA Dec 2026), Tableau, Excel, Marketplace, OpenSharing; materialization, parameters, relationships | p031, p032, p033, p036, p047 | OK |
| K17 | b06 | Outside tools: JDBC/ODBC via Connection details; Power BI ADBC driver default since Feb 2026 with Entra ID SSO; Tableau, Looker, Qlik, ThoughtSpot, Sigma via Partner Connect; Excel Add-in GA Sept 2026 with write-back and scheduled refresh; Google Sheets; Databricks ODBC Driver renamed from Simba Feb 2026; connecting user's permissions, appears in Query History | p034, p035 | OK |
| K18 | b06 scenario | On-time performance three ways: metric view prod.aviation.flight_metrics (on_time_rate, avg_delay), dashboard published without embedding with Monday email, Genie Agent with instructions, 5 trusted queries, 20 benchmarks, Slack; alert on_time_rate below 0.7 last hour to ops Slack plus job task after pipeline; check Query History next morning | p002, p036, p037, p038, p039, p040 | OK |
| K19 | b06 | Traps | p041, p042 | OK |
| K20 | b06 | Quizzes | p011, p012, p017, p018, p029, p030 | OK |

## Check results

- All checks passed: every point tagged and its key terms spoken in EN and ZH; no screen-pointing phrases; no symbols the voice misreads; every quiz reads all four options before its pause; EN and ZH paragraphs pair one to one.
