# Coverage report: lesson b04 audiobook

18 knowledge points, 18 covered in both languages. 41 paragraphs, 12 chapters, about 2198 English words and 5803 Chinese characters (about 16 and 25 minutes).

| Point | Source | Knowledge point | Paragraphs | Status |
| --- | --- | --- | --- | --- |
| K01 | b04 | Compute tabs answer three questions: who manages machines (serverless or classic), what work (interactive, automated, SQL BI), who shares it | p001, p003, p036 | OK |
| K02 | b04 | Kinds: serverless notebooks, all-purpose cluster, job compute, serverless jobs and pipelines, SQL warehouse, Model Serving and Apps compute, Lakebase compute with CU range and scale to zero | p004, p005 | OK |
| K03 | b04 | Serverless recommended default since 2025; classic for custom VMs, GPUs, init scripts, libraries, strict networks | p006, p036 | OK |
| K04 | b04 | Cluster: driver runs notebook process and plans, workers run tasks on partitions, autoscaling min max, single node | p007 | OK |
| K05 | b04 courses | Databricks Runtime bundles Spark, Delta, Python, libraries, Photon; LTS 3 years e.g. 18 LTS; ML variants; DBR 19 Spark 4.2 July 2026; serverless uses environment versions (6 in Sept 2026, courses on 5 and 6) | p008, p009 | OK |
| K06 | b04 | Cluster settings: runtime, node type, workers, auto-termination, access mode, tags, libraries, init scripts, Spark config; policies lock them | p010, p032 | OK |
| K07 | b04 | All-purpose vs job compute: interactive SKU higher DBU, job compute per run lower DBU, isolated; develop on all-purpose, run production on job compute or serverless jobs; tasks pick compute | p011, p012, p014, p015, p034, p037 | OK |
| K08 | b04 | Default Interactive Compute and Default Automated Compute objects Aug 2026; new classic job compute defaults to Auto access mode Nov 2026 | p013 | OK |
| K09 | b04 | Access modes: Standard (was Shared) many users isolated, some APIs restricted; Dedicated (was Single user, or a group) full APIs for ML GPU R; Auto new; No isolation shared cannot use UC; serverless always UC | p016, p017, p035, p038 | OK |
| K10 | b04 | SQL warehouse (SQL endpoint before 2022): SQL editor, queries, dashboards, alerts, Genie Agents, BI tools via JDBC ODBC; types serverless (recommended, Photon, intelligent workload management, predictive IO), pro, classic | p018, p019 | OK |
| K11 | b04 | Sizing: cluster size 2X-Small to 5X-Large for one heavy query speed; min max clusters for concurrency; auto stop; statement timeouts; query tags; default SQL warehouse GA Feb 2026 | p020, p021, p023, p024, p034, p039 | OK |
| K12 | b04 | Warehouse for SQL served to many; cluster for any language for engineering and science; both read UC | p022, p030, p035 | OK |
| K13 | b04 | Pools keep idle VMs warm, pay cloud not DBUs; policies JSON rules (node types, max workers, tags, auto-termination, runtime), grant a policy; serverless budget policies; budgets and usage dashboards with webhook alerts | p025, p026, p033, p040 | OK |
| K14 | b04 | system.billing.usage and list_prices; savings levers: job compute or serverless, auto-termination, right-size (out for concurrency, up for heavy queries), tag everything | p027, p031, p040 | OK |
| K15 | b04 | Decision guide: SQL and BI to serverless warehouse; notebooks to serverless notebooks; schedules to serverless jobs; declarative tables to serverless pipelines; GPU training to AI Runtime serverless GPU; endpoints to Model Serving; web UI to Apps compute Medium Large; millisecond rows to Lakebase | p028, p029, p030, p041 | OK |
| K16 | b04 scenario | Cut the bill: query billing usage by sku and cluster, move nightly jobs to serverless, auto-terminate 30 min, raise max clusters for 9 a.m. rush, policy with team tag and max 8 workers, budget webhook | p002, p031, p032, p033 | OK |
| K17 | b04 | Traps | p034, p035 | OK |
| K18 | b04 | Quizzes | p014, p015, p023, p024 | OK |

## Check results

- All checks passed: every point tagged and its key terms spoken in EN and ZH; no screen-pointing phrases; no symbols the voice misreads; every quiz reads all four options before its pause; EN and ZH paragraphs pair one to one.
