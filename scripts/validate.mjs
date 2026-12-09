// Validates content/ JSON against docs/CONTENT-SPEC.md. Usage: node scripts/validate.mjs [path-filter]
import fs from 'node:fs';
import path from 'node:path';

import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const C = (...p) => path.join(root, 'content', ...p);
const filter = process.argv[2] || '';
const errors = [];
const warns = [];
const err = (f, m) => errors.push(`${f}: ${m}`);
const warn = (f, m) => warns.push(`${f}: ${m}`);

const blueprint = JSON.parse(fs.readFileSync(C('blueprint.json'), 'utf8'));
const skills = new Set();
const tasks = new Map();
for (const d of blueprint.domains) for (const t of d.tasks) { tasks.set(t.id, { d: d.id, skills: t.skills.map((s) => s.id) }); t.skills.forEach((s) => skills.add(s.id)); }
const serviceIds = new Set(JSON.parse(fs.readFileSync(C('service-ids.json'), 'utf8')).map((x) => x[0]));

const isBi = (o) => o && typeof o.en === 'string' && typeof o.zh === 'string' && o.en.trim() && o.zh.trim();
const hasZh = (s) => /[一-鿿]/.test(s);
function bi(f, where, o) {
  if (!isBi(o)) { err(f, `${where}: not a bilingual {en,zh}`); return; }
  if (!hasZh(o.zh) && !((o.zh === o.en && o.en.length <= 48) || (/[()_\/.=\[\]]/.test(o.en) && o.en.length <= 140))) err(f, `${where}: zh has no Chinese`); // short proper nouns and code expressions may stay as-is
  const r = o.zh.length / Math.max(1, o.en.length);
  if (o.en.length > 120 && r < 0.18) warn(f, `${where}: zh looks much shorter than en (${o.zh.length} vs ${o.en.length})`);
}
const words = (s) => s.trim().split(/\s+/).length;
function sources(f, where, s) {
  if (!Array.isArray(s) || !s.length) return err(f, `${where}: sources missing`);
  s.forEach((x, i) => { if (!x?.url?.startsWith('https://') || !x.title) err(f, `${where}.sources[${i}] bad`); });
}
function svc(f, where, arr) { (arr || []).forEach((s) => { if (!serviceIds.has(s)) err(f, `${where}: unknown service id "${s}"`); }); }

// Lessons
const lessonDir = C('lessons');
if (fs.existsSync(lessonDir)) for (const fn of fs.readdirSync(lessonDir).filter((x) => x.endsWith('.json'))) {
  const f = `lessons/${fn}`; if (filter && !f.includes(filter)) continue;
  let L; try { L = JSON.parse(fs.readFileSync(path.join(lessonDir, fn), 'utf8')); } catch (e) { err(f, 'invalid JSON ' + e.message); continue; }
  const t = tasks.get(L.id); if (!t) { err(f, `unknown task id ${L.id}`); continue; }
  if (L.domain !== t.d) err(f, 'domain mismatch');
  bi(f, 'title', L.title); bi(f, 'summary', L.summary);
  (L.objectives || []).forEach((o, i) => bi(f, `objectives[${i}]`, o));
  const covered = new Set();
  (L.sections || []).forEach((s, i) => {
    bi(f, `sections[${i}].heading`, s.heading); bi(f, `sections[${i}].body`, s.body);
    (s.skills || []).forEach((k) => { if (!skills.has(k)) err(f, `sections[${i}] unknown skill ${k}`); covered.add(k); });
    if (s.body?.en && words(s.body.en) < 120) warn(f, `sections[${i}] body short (${words(s.body.en)} words)`);
  });
  t.skills.forEach((k) => { if (!covered.has(k)) err(f, `skill ${k} not covered by any section`); });
  const n = (k) => (L[k] || []).length;
  if (n('keyPoints') < 8) warn(f, `keyPoints ${n('keyPoints')} < 8`);
  if (n('traps') < 5) warn(f, `traps ${n('traps')} < 5`);
  if (n('flashcards') < 10) warn(f, `flashcards ${n('flashcards')} < 10`);
  if (n('checks') < 4) warn(f, `checks ${n('checks')} < 4`);
  if (n('match') < 6) warn(f, `match ${n('match')} < 6`);
  if (n('podcast') < 18) warn(f, `podcast ${n('podcast')} < 18`);
  (L.keyPoints || []).forEach((o, i) => bi(f, `keyPoints[${i}]`, o));
  (L.traps || []).forEach((o, i) => bi(f, `traps[${i}]`, o));
  (L.comparisons || []).forEach((c, i) => { bi(f, `comparisons[${i}].title`, c.title); const w = c.columns?.length; (c.rows || []).forEach((r, j) => { if (r.cells?.length !== w) err(f, `comparisons[${i}].rows[${j}] cell count`); r.cells?.forEach((x, k) => bi(f, `comparisons[${i}].rows[${j}][${k}]`, x)); }); });
  if (L.diagram) { const ids = new Set((L.diagram.nodes || []).map((x) => x.id)); (L.diagram.nodes || []).forEach((x, i) => { bi(f, `diagram.nodes[${i}]`, x.label); if (x.service && !serviceIds.has(x.service)) err(f, `diagram node service ${x.service}`); if (!(x.x >= 0 && x.x <= 1600 && x.y >= 0 && x.y <= 900)) err(f, `diagram node ${x.id} coords`); }); (L.diagram.edges || []).forEach((e, i) => { if (!ids.has(e.from) || !ids.has(e.to)) err(f, `diagram.edges[${i}] bad ref`); }); } else err(f, 'diagram missing');
  if (L.scenario) { bi(f, 'scenario.title', L.scenario.title); bi(f, 'scenario.context', L.scenario.context); (L.scenario.walkthrough || []).forEach((o, i) => bi(f, `scenario.walkthrough[${i}]`, o)); } else err(f, 'scenario missing');
  (L.flashcards || []).forEach((c, i) => { bi(f, `flashcards[${i}].front`, c.front); bi(f, `flashcards[${i}].back`, c.back); if (!c.id) err(f, `flashcards[${i}] id`); if (c.skill && !skills.has(c.skill)) err(f, `flashcards[${i}] skill ${c.skill}`); });
  (L.checks || []).forEach((c, i) => { bi(f, `checks[${i}].q`, c.q); if (c.options?.length !== 4) err(f, `checks[${i}] needs 4 options`); c.options?.forEach((o, j) => bi(f, `checks[${i}].options[${j}]`, o)); if (!(c.answer >= 0 && c.answer < 4)) err(f, `checks[${i}] answer`); bi(f, `checks[${i}].why`, c.why); });
  (L.match || []).forEach((m, i) => { bi(f, `match[${i}].term`, m.term); bi(f, `match[${i}].def`, m.def); });
  (L.podcast || []).forEach((p, i) => { if (!['A', 'B'].includes(p.speaker)) err(f, `podcast[${i}] speaker`); bi(f, `podcast[${i}]`, p); });
  svc(f, 'services', L.services); sources(f, 'lesson', L.sources);
}

// Questions
const qDir = C('questions'); const qids = new Set(); let qn = 0; const pos = [0, 0, 0, 0, 0, 0];
if (fs.existsSync(qDir)) for (const fn of fs.readdirSync(qDir).filter((x) => x.endsWith('.json'))) {
  const f = `questions/${fn}`;
  let A; try { A = JSON.parse(fs.readFileSync(path.join(qDir, fn), 'utf8')); } catch (e) { err(f, 'invalid JSON ' + e.message); continue; }
  if (!Array.isArray(A)) { err(f, 'not an array'); continue; }
  for (const q of A) {
    const w = `${q.id}`; qn++;
    if (qids.has(q.id)) err(f, `duplicate id ${q.id}`); qids.add(q.id);
    if (filter && !f.includes(filter)) continue;
    const t = tasks.get(q.task); if (!t) { err(f, `${w} unknown task ${q.task}`); continue; }
    if (q.domain !== t.d) err(f, `${w} domain mismatch`);
    (q.skills || []).forEach((k) => { if (!t.skills.includes(k)) err(f, `${w} skill ${k} not in task ${q.task}`); });
    if (!q.skills?.length) err(f, `${w} no skills`);
    if (![1, 2, 3].includes(q.difficulty)) err(f, `${w} difficulty`);
    if (!['design', 'action', 'diagnostic'].includes(q.kind)) err(f, `${w} kind`);
    bi(f, `${w}.stem`, q.stem); bi(f, `${w}.explanation`, q.explanation);
    const nc = (q.options || []).filter((o) => o.correct).length;
    if (q.type === 'single') { if (q.options?.length !== 4 || nc !== 1 || q.pick !== 1) err(f, `${w} single needs 4 options/1 correct/pick 1`); }
    else if (q.type === 'multiple') { if (!((q.options?.length === 5 && nc === 2) || (q.options?.length === 6 && nc === 3)) || q.pick !== nc) err(f, `${w} multiple needs 5/2 or 6/3 and pick`); }
    else err(f, `${w} type`);
    (q.options || []).forEach((o, i) => { bi(f, `${w}.options[${i}].text`, o.text); bi(f, `${w}.options[${i}].why`, o.why); if (o.correct && q.type === 'single') pos[i]++; });
    if (q.stem?.en && words(q.stem.en) < 15) warn(f, `${w} stem short (${words(q.stem.en)} words)`);
    (q.knowledge || []).forEach((o, i) => bi(f, `${w}.knowledge[${i}]`, o));
    svc(f, `${w}.services`, q.services); sources(f, w, q.sources);
  }
}

// Services & glossary
const svcFiles = fs.existsSync(C('services')) ? fs.readdirSync(C('services')).filter((x) => x.endsWith('.json')).map((x) => 'services/' + x) : [];
const seenSvc = new Set();
for (const name of [...svcFiles, 'glossary.json']) {
  const p = C(name); if (!fs.existsSync(p) || (filter && !name.includes(filter))) continue;
  let A; try { A = JSON.parse(fs.readFileSync(p, 'utf8')); } catch (e) { err(name, 'invalid JSON ' + e.message); continue; }
  const seen = name.startsWith('services') ? seenSvc : new Set();
  for (const x of A) {
    if (seen.has(x.id)) err(name, `duplicate ${x.id}`); seen.add(x.id);
    if (name.startsWith('services')) { if (!serviceIds.has(x.id)) err(name, `unknown id ${x.id}`); bi(name, `${x.id}.summary`, x.summary); (x.capabilities || []).forEach((o, i) => bi(name, `${x.id}.capabilities[${i}]`, o)); (x.limits || []).forEach((o, i) => bi(name, `${x.id}.limits[${i}]`, o)); bi(name, `${x.id}.useWhen`, x.useWhen); bi(name, `${x.id}.notWhen`, x.notWhen); (x.examAngles || []).forEach((o, i) => bi(name, `${x.id}.examAngles[${i}]`, o)); svc(name, `${x.id}.related`, x.related); (x.tasks || []).forEach((t) => { if (!tasks.has(t)) err(name, `${x.id} task ${t}`); }); }
    else { bi(name, `${x.id}.term`, x.term); bi(name, `${x.id}.def`, x.def); svc(name, `${x.id}.services`, x.services); (x.tasks || []).forEach((t) => { if (!tasks.has(t)) err(name, `${x.id} task ${t}`); }); }
  }
}

warns.slice(0, 80).forEach((w) => console.log('WARN ', w));
errors.slice(0, 200).forEach((e) => console.log('ERROR', e));
console.log(`\n${errors.length} errors, ${warns.length} warnings. Questions: ${qn}. Single-answer correct positions A-D: ${pos.slice(0, 4).join('/')}`);
process.exit(errors.length ? 1 : 0);
