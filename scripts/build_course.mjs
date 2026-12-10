// Converts the learner's Databricks Academy notebook exports (the DBNov2026 folder) into cell-by-cell JSON
// for the private course viewer. The output is course material (© Databricks) and is NOT committed:
// it goes to _private/course/ (gitignored) and, for the live site, to the private R2 bucket.
//
// Usage: node scripts/build_course.mjs "<path to DBNov2026>" [outDir=_private/course]
import fs from 'node:fs';
import path from 'node:path';

const SRC = process.argv[2];
const OUT = process.argv[3] || '_private/course';
if (!SRC || !fs.existsSync(SRC)) { console.error('Usage: node scripts/build_course.mjs "<path to DBNov2026>"'); process.exit(1); }

const COURSES = [
  { prefix: '1 ', id: '5857', title: { en: 'Building RAG Agents with Agent Bricks', zh: '用 Agent Bricks 构建 RAG 智能体' } },
  { prefix: '2 ', id: '5856', title: { en: 'Building Agentic Applications on Databricks', zh: '在 Databricks 上构建智能体应用' } },
  { prefix: '3 ', id: '5062', title: { en: 'Agent Evaluation on Databricks', zh: 'Databricks 上的智能体评估' } },
  { prefix: '4 ', id: '5855', title: { en: 'Deploying and Monitoring Agents on Databricks', zh: '在 Databricks 上部署与监控智能体' } },
];
const TEXT_EXT = new Set(['.py', '.sql', '.yaml', '.yml', '.toml', '.json', '.md', '.txt', '.html', '.ipynb', '.csv', '.mf']);
const SKIP_DIR = /[\\/](\.db_internal|\.assistant|__pycache__|node_modules)([\\/]|$)/;
const MAX = 400_000;

function walk(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dir, e.name);
    if (SKIP_DIR.test(p + path.sep)) return [];
    return e.isDirectory() ? walk(p) : [p];
  });
}

function kindOf(rel) {
  const b = path.basename(rel);
  if (/\.conversations[\\/]/.test(rel) || /New query/.test(b)) return 'notes';
  if (/agent-app[\\/]/.test(rel)) return 'app';
  if (/^AGENDA/i.test(b)) return 'agenda';
  if (/Version Info/i.test(b)) return 'info';
  if (/Lecture/i.test(b) && /Appendix/i.test(b)) return 'appendix';
  if (/Appendix/i.test(b)) return 'appendix';
  if (/Lecture/i.test(b)) return 'lecture';
  if (/Demo/i.test(b)) return 'demo';
  if (/\.(ya?ml|toml|json|mf)$/i.test(b)) return 'config';
  if (/\bLab\b/i.test(b) && !/Setup/i.test(b)) return 'lab';
  if (/Includes[\\/]|Setup|Configuration|_common|_lib/i.test(rel)) return 'setup';
  return 'other';
}

// A Databricks .py/.sql source export: cells separated by "COMMAND ----------", markdown and magics behind "MAGIC".
function parseNotebook(text, ext) {
  const c = ext === '.sql' ? '--' : '#';
  const body = text.replace(/\r/g, '').replace(new RegExp(`^${c} Databricks notebook source\\n`), '');
  const parts = body.split(new RegExp(`\\n${c} COMMAND ----------\\n`));
  return parts.map((raw) => {
    let lines = raw.replace(/^\n+|\n+$/g, '').split('\n');
    let title;
    if (lines[0]?.startsWith(`${c} DBTITLE`)) { title = lines[0].replace(/^.*?DBTITLE\s+\d+,?/, '').trim(); lines = lines.slice(1); }
    const magic = lines.length && lines.every((l) => l.startsWith(`${c} MAGIC`) || !l.trim());
    if (magic) {
      const src = lines.map((l) => l.replace(new RegExp(`^${c} MAGIC ?`), '')).join('\n');
      const m = src.match(/^%(\S+)\s*\n?([\s\S]*)$/);
      const cmd = m?.[1] ?? ''; const rest = m ? m[2] : src;
      if (cmd.startsWith('md')) return { t: 'md', src: rest, title };
      if (cmd === 'sql') return { t: 'code', lang: 'sql', src: rest, title };
      if (cmd === 'pip' || cmd === 'sh') return { t: 'code', lang: 'bash', src: `%${cmd} ${rest}`.trim(), title };
      if (cmd === 'run') return { t: 'code', lang: 'run', src: `%run ${rest}`.trim(), title };
      if (cmd === 'python') return { t: 'code', lang: 'python', src: rest, title };
      return { t: 'code', lang: 'text', src, title };
    }
    return { t: 'code', lang: ext === '.sql' ? 'sql' : 'python', src: lines.join('\n'), title };
  }).filter((x) => x.src.trim());
}

function asCells(file, text) {
  const ext = path.extname(file).toLowerCase();
  if ((ext === '.py' || ext === '.sql') && /^(#|--) Databricks notebook source/.test(text)) return { notebook: true, cells: parseNotebook(text, ext) };
  if (ext === '.ipynb') {
    try {
      const nb = JSON.parse(text);
      return { notebook: true, cells: (nb.cells || []).map((c) => ({ t: c.cell_type === 'markdown' ? 'md' : 'code', lang: 'sql', src: [].concat(c.source || []).join(''),
        out: (c.outputs || []).map((o) => [].concat(o.text || o.data?.['text/plain'] || []).join('')).join('\n') || undefined })) };
    } catch { /* fall through to plain text */ }
  }
  const lang = { '.py': 'python', '.sql': 'sql', '.yaml': 'yaml', '.yml': 'yaml', '.toml': 'toml', '.json': 'json', '.html': 'html', '.md': 'md' }[ext] || 'text';
  return { notebook: false, cells: [{ t: lang === 'md' ? 'md' : 'code', lang, src: text.replace(/\r/g, '') }] };
}

const slug = (s) => s.toLowerCase().replace(/\.(py|sql|ipynb)$/, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 70);
fs.mkdirSync(OUT, { recursive: true });
const index = { built: new Date().toISOString(), courses: [] };
for (const c of COURSES) {
  const dir = fs.readdirSync(SRC).find((d) => d.startsWith(c.prefix));
  if (!dir) continue;
  const root = path.join(SRC, dir);
  const files = [];
  const seen = new Set();
  for (const f of walk(root).sort()) {
    const ext = path.extname(f).toLowerCase();
    if (!TEXT_EXT.has(ext)) continue;
    const st = fs.statSync(f); if (st.size > MAX || st.size === 0) continue;
    const rel = path.relative(root, f).replace(/\\/g, '/');
    const text = fs.readFileSync(f, 'utf8');
    if (/assistant-settings\.json$/.test(rel)) continue;
    let id = slug(path.basename(f)); while (seen.has(id)) id += '-2'; seen.add(id);
    const { notebook, cells } = asCells(f, text);
    const name = path.basename(f).replace(/\.(py|sql|ipynb)$/, '').replace(/^___DBCONVERSATION___\(\)_\s*/, 'Assistant chat: ');
    files.push({ id, name, rel, kind: kindOf(rel), notebook, cells });
  }
  const order = { agenda: 0, lecture: 1, demo: 1, lab: 1, appendix: 2, notes: 3, app: 4, config: 5, setup: 6, info: 7, other: 8 };
  const main = (k) => ['lecture', 'demo', 'lab', 'appendix'].includes(k);
  files.sort((a, b) => (main(a.kind) && main(b.kind) ? a.name.localeCompare(b.name, 'en', { numeric: true }) : (order[a.kind] - order[b.kind]) || a.name.localeCompare(b.name, 'en', { numeric: true })));
  fs.writeFileSync(path.join(OUT, `course-${c.id}.json`), JSON.stringify({ id: c.id, title: c.title, files }));
  index.courses.push({ id: c.id, title: c.title, files: files.map(({ cells, ...m }) => ({ ...m, cells: cells.length })) });
  console.log(`${c.id}: ${files.length} files, ${files.reduce((n, f) => n + f.cells.length, 0)} cells`);
}
fs.writeFileSync(path.join(OUT, 'index.json'), JSON.stringify(index, null, 1));
console.log(`wrote ${OUT}`);
