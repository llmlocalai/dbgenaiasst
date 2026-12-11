# Coverage report: lesson b03 audiobook

19 knowledge points, 19 covered in both languages. 42 paragraphs, 12 chapters, about 2422 English words and 6691 Chinese characters (about 17 and 29 minutes).

| Point | Source | Knowledge point | Paragraphs | Status |
| --- | --- | --- | --- | --- |
| K01 | b03 | Before 2022 per-workspace Hive metastore: separate permissions, no lineage, tables only; hive_metastore catalog is legacy, migrate with UCX, SYNC, SET MANAGED | p003, p006, p036 | OK |
| K02 | b03 | Unity Catalog GA 2022, default since late 2023: one namespace, one permission model ANSI GRANT REVOKE plus ABAC, automatic lineage, audit in system tables, governs files models functions AI services skills secrets container images | p001, p004, p005, p042 | OK |
| K03 | b03 | Hierarchy library: metastore building, catalog floor, schema shelf, objects books; catalog per environment or domain; schema equals database; three-part name; USE CATALOG and USE SCHEMA shortcut | p007, p008, p035, p037 | OK |
| K04 | b03 | Objects in a schema: tables Delta default Iceberg managed GA May 2026, views, materialized views, streaming tables, metric views with MEASURE, volumes for files, functions also agent tools, registered models with versions and aliases, skills secrets model services | p009, p010, p011, p038 | OK |
| K05 | b03 | Metastore-level plumbing: storage credentials, external locations, connections, shares, recipients, providers, clean rooms | p012 | OK |
| K06 | b03 | Managed vs external: managed in UC managed storage, auto optimizations (compaction, liquid clustering, predictive optimization), DROP deletes files with UNDROP 7 days, default choice; external at your path, DROP removes metadata only | p013, p014, p036, p039 | OK |
| K07 | b03 | External chain: IAM role, storage credential, external location (path plus credential) with READ FILES and CREATE EXTERNAL TABLE, external table or volume; users never touch keys | p015, p039 | OK |
| K08 | b03 | Lakehouse Federation: connection plus foreign catalog to query Postgres, MySQL, Snowflake, BigQuery, SQL Server in place, governed | p016 | OK |
| K09 | b03 5856 | Permission rules: path of USE privileges plus SELECT; inherit downward incl future tables; owners and MANAGE grant; admins all; agents only reach what the user can | p017, p018, p021, p022, p035, p040 | OK |
| K10 | b03 | Privileges: BROWSE metadata and request access, MODIFY, READ VOLUME WRITE VOLUME, EXECUTE on functions models services, CREATE TABLE, SHOW GRANTS; grant to groups, service principals for jobs | p019, p033 | OK |
| K11 | b03 | Row filters and column masks; ABAC GA April 2026 with governed tags, views and AI securables, DENY; workspace-catalog binding | p020, p034, p040 | OK |
| K12 | b03 5062 | Catalog Explorer: tree plus My Data, External Data, OpenSharing, Clean Rooms; table tabs Overview, Sample Data, Details, Permissions, History (time travel VERSION AS OF), Lineage with impact analysis, Insights, Quality; model tabs incl Traces; wikis | p023, p024, p025, p034 | OK |
| K13 | b03 | Layouts: catalog per environment schema per layer or domain, or catalog per domain schema per layer; bind prod to prod workspace | p026, p032 | OK |
| K14 | b03 | Medallion: bronze raw append-only, silver cleaned deduplicated typed one row per entity, gold business aggregates; hops are pipelines or job tasks; built-in samples and system catalogs | p027, p028, p041 | OK |
| K15 | b03 | A table is Parquet files plus a transaction log (_delta_log or Iceberg metadata): ACID incl multi-statement multi-table, time travel and RESTORE, schema enforcement and evolution, type widening, MERGE UPDATE DELETE, change data feed, liquid clustering, deletion vectors | p029, p030, p041 | OK |
| K16 | b03 | Iceberg: managed and foreign Iceberg, Iceberg REST catalog for Snowflake, Trino, Spark; UniForm exposes Delta as Iceberg; engines and governance over open files | p031 | OK |
| K17 | b03 scenario | Aviation data home: catalog hackathon, schemas aviation bronze silver gold, managed volume raw files, grants to team and MODIFY to pipeline service principal, tag pii and mask, comments via Genie Code, check lineage | p002, p032, p033, p034 | OK |
| K18 | b03 | Traps | p035, p036 | OK |
| K19 | b03 | Quizzes | p021, p022 | OK |

## Check results

- All checks passed: every point tagged and its key terms spoken in EN and ZH; no screen-pointing phrases; no symbols the voice misreads; every quiz reads all four options before its pause; EN and ZH paragraphs pair one to one.
