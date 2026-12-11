# Coverage report: lesson b05 audiobook

21 knowledge points, 21 covered in both languages. 41 paragraphs, 12 chapters, about 2354 English words and 6511 Chinese characters (about 17 and 28 minutes).

| Point | Source | Knowledge point | Paragraphs | Status |
| --- | --- | --- | --- | --- |
| K01 | b05 | Lakeflow brand since June 2025: Connect (Data Ingestion), Spark Declarative Pipelines (was DLT, then Lakeflow Declarative Pipelines), Lakeflow Jobs (was Databricks Jobs, Workflows) with Runs, Designer (Visual Data Prep, GA June 2026) | p001, p003, p004, p036 | OK |
| K02 | b05 | Story: Connect brings data in, pipelines or Designer transform to medallion tables, Jobs schedule, Runs shows what happened; Workflows and DLT merged into Jobs and Pipelines June 2025 | p005, p035, p041 | OK |
| K03 | b05 | Upload files to create a table or into a volume | p006 | OK |
| K04 | b05 | Managed connectors: SaaS (Salesforce, Workday, ServiceNow, HubSpot, Google Analytics, Jira, SharePoint) and databases (SQL Server, PostgreSQL, MySQL, Oracle) with CDC; Databricks runs pipeline; many behind Previews; query-based connectors GA May 2026 | p007, p031 | OK |
| K05 | b05 | Auto Loader cloudFiles: incremental new files only, schema inference and evolution; COPY INTO idempotent batch SQL; Zerobus Ingest pushes events over gRPC REST Kafka-compatible; Kafka Kinesis Event Hubs streaming; federation | p008 | OK |
| K06 | b05 | Rule of thumb: SaaS or DB managed connector; continuous files Auto Loader in a pipeline; one-off upload; app events Zerobus or Kafka | p009, p037 | OK |
| K07 | b05 | Pipeline is declarative: declare tables and definitions; engine orders, runs incrementally, retries, tracks quality | p010, p034 | OK |
| K08 | b05 | Streaming table processes each new row once, bronze, CDC with AUTO CDC (was APPLY CHANGES); materialized view keeps a query result fresh, incremental recompute, silver gold | p011, p038 | OK |
| K09 | b05 | SQL CREATE OR REFRESH STREAMING TABLE with STREAM read_files; Python from pyspark import pipelines as dp with dp.table and dp.materialized_view; import dlt still runs | p012 | OK |
| K10 | b05 | Expectations: CONSTRAINT EXPECT ON VIOLATION DROP ROW with pass fail metrics; flows, sinks, parameters; real-time mode GA Oct 2026; triggered vs continuous; development vs production; event log and DAG in Lakeflow Pipelines Editor GA May 2026; standalone pipelines; serverless default; DLT SKUs | p013, p014, p032 | OK |
| K11 | b05 | Job: DAG of tasks plus triggers, compute, parameters, notifications, permissions; task types notebook, Python script, wheel, JAR, SQL incl alert, pipeline, dbt, Run Job, If else, For each, AI Function task, Genie Code task, dashboard refresh | p015 | OK |
| K12 | b05 | Triggers: scheduled cron or continuous, file arrival, table update GA Sept 2026, upstream job completion Beta Nov 2026, manual API CLI bundles | p016, p033 | OK |
| K13 | b05 | Job features: dynamic values like job start time, task values, retries and timeouts, repair run, run as service principal, disabled tasks, queueing and max concurrent runs | p017, p024, p025, p033, p035 | OK |
| K14 | b05 | Job vs pipeline: pipeline defines how tables are built, job decides when and in what order; jobs contain pipeline tasks | p018, p019, p020, p039 | OK |
| K15 | b05 | Runs unified list GA May 2026: job runs and pipeline updates, filters, top five error codes; job vs job run vs task run; pipeline update; run states incl succeeded with failures | p021, p022, p039 | OK |
| K16 | b05 | From failure: output and logs, compute, repair, Genie Code diagnose; Genie ZeroOps Beta Nov 2026; Runs vs Query History vs MLflow runs; system lakeflow tables | p023, p034 | OK |
| K17 | b05 | Visual Data Prep = Lakeflow Designer (Preview Apr, GA Jun 2026): canvas operators (Source, Filter, Join, Pivot, Aggregate, Formula, AI Function, Output), live preview, Genie Code builds; file in workspace and Git; compiles to SDP writing UC tables or files; schedule, bundles, lineage; custom operators renamed Oct 2026 | p026, p027, p028, p035 | OK |
| K18 | b05 | Declarative Automation Bundles (DABs renamed March 2026): YAML resources, targets dev prod with variables, bundle validate deploy run; UI edits update YAML since May 2026 | p029, p030, p040 | OK |
| K19 | b05 scenario | Automate aviation: Postgres connector to bronze carriers, streaming table read_files bronze flights, silver MV with expectation drop null flight id, gold delays by carrier, job on file arrival with pipeline, alert, dashboard refresh as service principal, watch Runs, repair, bundle | p002, p031, p032, p033 | OK |
| K20 | b05 | Traps | p034, p035 | OK |
| K21 | b05 | Quizzes | p019, p020, p024, p025 | OK |

## Check results

- All checks passed: every point tagged and its key terms spoken in EN and ZH; no screen-pointing phrases; no symbols the voice misreads; every quiz reads all four options before its pause; EN and ZH paragraphs pair one to one.
