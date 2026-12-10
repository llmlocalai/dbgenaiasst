// Validates content/labs/*.json against the Lab schema in docs/LABS.md.
// Usage: node scripts/validate_labs.mjs [h01 h02 ...]   (no args = every lab)
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const read = (p) => JSON.parse(fs.readFileSync(path.join(root, p), 'utf8'));
const labDir = path.join(root, 'content', 'labs');
const allLabIds = fs.existsSync(labDir) ? fs.readdirSync(labDir).filter((f) => /^h\d+\.json$/.test(f)).map((f) => f.slice(0, -5)).sort() : [];
const want = process.argv.slice(2).length ? process.argv.slice(2) : allLabIds;

const db101 = Object.fromEntries(fs.readdirSync(path.join(root, 'content/db101/lessons')).map((f) => { const l = read(`content/db101/lessons/${f}`); return [l.id, new Set(l.sections.map((s) => s.id))]; }));
const exam = Object.fromEntries(fs.readdirSync(path.join(root, 'content/lessons')).map((f) => { const l = read(`content/lessons/${f}`); return [l.id, new Set(l.sections.map((s) => s.id))]; }));
const services = new Set(read('content/service-ids.json').map((x) => x[0]));
const CJK = /[一-鿿]/;
const LANGS = new Set(['python', 'sql', 'bash', 'yaml', 'toml', 'json', 'text']);

let errors = 0; let warnings = 0;
function check(labId) {
  const errs = []; const warns = [];
  const E = (m) => errs.push(m); const W = (m) => warns.push(m);
  let lab;
  try { lab = read(`content/labs/${labId}.json`); } catch (e) { console.log(`✗ ${labId}: cannot parse: ${e.message}`); errors++; return; }

  const bi = (v, where, prose = true) => {
    if (!v || typeof v !== 'object' || typeof v.en !== 'string' || typeof v.zh !== 'string') return E(`${where}: not a {en, zh} pair`);
    if (!v.en.trim() || !v.zh.trim()) return E(`${where}: empty en or zh`);
    if (prose && v.en.split(/\s+/).length >= 3 && !CJK.test(v.zh)) E(`${where}: zh has no Chinese text`);
    const fe = (v.en.match(/```/g) || []).length; const fz = (v.zh.match(/```/g) || []).length;
    if (fe !== fz) E(`${where}: code fences differ between en (${fe}) and zh (${fz})`);
  };
  const code = (c, where) => {
    if (c == null) return;
    if (typeof c === 'string') { if (!c.trim()) E(`${where}: empty code`); return; }
    if (typeof c.en !== 'string' || typeof c.zh !== 'string') return E(`${where}: code must be a string or {en, zh}`);
    const a = c.en.split('\n').length; const b = c.zh.split('\n').length;
    if (a !== b) E(`${where}: en code has ${a} lines, zh has ${b} (must be one-to-one)`);
    if (!CJK.test(c.zh)) W(`${where}: bilingual code with no Chinese comments; use a plain string instead`);
  };
  const link = (l, where) => {
    if (!['101', 'exam', 'lab', 'service'].includes(l.kind)) return E(`${where}: bad kind ${l.kind}`);
    if (l.kind === '101') { if (!db101[l.id]) E(`${where}: unknown 101 lesson ${l.id}`); else if (l.anchor && !db101[l.id].has(l.anchor)) E(`${where}: 101 ${l.id} has no section ${l.anchor}`); }
    if (l.kind === 'exam') { if (!exam[l.id]) E(`${where}: unknown exam lesson ${l.id}`); else if (l.anchor && !exam[l.id].has(l.anchor)) E(`${where}: exam ${l.id} has no section ${l.anchor}`); }
    if (l.kind === 'lab' && !allLabIds.includes(l.id) && !/^h\d\d$/.test(l.id)) E(`${where}: unknown lab ${l.id}`);
    if (l.kind === 'service' && !services.has(l.id)) E(`${where}: unknown service ${l.id}`);
    bi(l.why, `${where}.why`);
  };

  if (lab.id !== labId) E(`id ${lab.id} does not match file name`);
  for (const k of ['title', 'summary', 'setup']) bi(lab[k], k);
  bi(lab.course?.title, 'course.title');
  if (!Array.isArray(lab.course?.notebooks) || !lab.course.notebooks.length) E('course.notebooks missing');
  if (![1, 2, 3].includes(lab.level)) E('level must be 1, 2 or 3');
  if (!(lab.minutes > 0)) E('minutes missing');
  (lab.objectives || []).forEach((o, i) => bi(o, `objectives[${i}]`));
  if ((lab.objectives || []).length < 3) E('need at least 3 objectives');

  const ids = new Set(); const uniq = (id, where) => { if (!id) E(`${where}: missing id`); else if (ids.has(id)) E(`${where}: duplicate id ${id}`); else ids.add(id); };
  (lab.concepts || []).forEach((c, i) => { uniq(c.id, `concepts[${i}]`); bi(c.heading, `concepts[${i}].heading`); bi(c.body, `concepts[${i}].body`); });
  if ((lab.concepts || []).length < 2) E('need at least 2 concepts');
  let steps = 0;
  (lab.parts || []).forEach((p, i) => {
    uniq(p.id, `parts[${i}]`); bi(p.title, `parts[${i}].title`); bi(p.intro, `parts[${i}].intro`);
    (p.steps || []).forEach((s, j) => {
      const w = `parts[${i}].steps[${j}]`; steps++;
      uniq(s.id, w); bi(s.title, `${w}.title`); bi(s.explain, `${w}.explain`);
      if (s.why) bi(s.why, `${w}.why`); if (s.pitfall) bi(s.pitfall, `${w}.pitfall`);
      code(s.code, `${w}.code`); code(s.output, `${w}.output`);
      if (s.code && !LANGS.has(s.lang)) E(`${w}: code needs lang (${[...LANGS].join('|')})`);
      (s.links || []).forEach((l, k) => link(l, `${w}.links[${k}]`));
    });
  });
  if ((lab.parts || []).length < 2) E('need at least 2 parts');
  if (steps < 8) E(`need at least 8 worked steps (have ${steps})`);
  (lab.exercises || []).forEach((x, i) => {
    const w = `exercises[${i}]`; uniq(x.id, w);
    bi(x.title, `${w}.title`); bi(x.task, `${w}.task`); bi(x.explain, `${w}.explain`);
    (x.hints || []).forEach((h, j) => bi(h, `${w}.hints[${j}]`));
    if (!(x.hints || []).length) E(`${w}: needs at least one hint`);
    code(x.solution, `${w}.solution`); if (!x.solution) E(`${w}: solution missing`);
    if (![1, 2, 3].includes(x.level)) E(`${w}: level must be 1, 2 or 3`);
    if (x.lang && !LANGS.has(x.lang)) E(`${w}: bad lang`);
  });
  if ((lab.exercises || []).length < 3) E('need at least 3 exercises');

  const d = lab.diagram;
  if (!d?.nodes?.length) E('diagram missing');
  else {
    bi(d.title, 'diagram.title'); if (d.caption) bi(d.caption, 'diagram.caption');
    const nid = new Set(d.nodes.map((n) => n.id));
    d.nodes.forEach((n, i) => { bi(n.label, `diagram.nodes[${i}].label`, false); if (n.note) bi(n.note, `diagram.nodes[${i}].note`); if (!(n.x >= 80 && n.x <= 920 && n.y >= 40 && n.y <= 560)) E(`diagram node ${n.id} outside 80..920 x 40..560`); if (n.service && !services.has(n.service)) E(`diagram node ${n.id}: unknown service ${n.service}`); });
    (d.edges || []).forEach((e, i) => { if (!nid.has(e.from) || !nid.has(e.to)) E(`diagram.edges[${i}] references a missing node`); if (e.label) bi(e.label, `diagram.edges[${i}].label`, false); });
    (d.steps || []).forEach((s, i) => { bi(s.text, `diagram.steps[${i}].text`); s.nodes.forEach((n) => { if (!nid.has(n)) E(`diagram.steps[${i}] references missing node ${n}`); }); });
  }
  (lab.keyPoints || []).forEach((k, i) => bi(k, `keyPoints[${i}]`));
  (lab.traps || []).forEach((k, i) => bi(k, `traps[${i}]`));
  if ((lab.keyPoints || []).length < 5) E('need at least 5 keyPoints');
  if ((lab.traps || []).length < 3) E('need at least 3 traps');
  (lab.checks || []).forEach((c, i) => {
    bi(c.q, `checks[${i}].q`); bi(c.why, `checks[${i}].why`); (c.options || []).forEach((o, j) => bi(o, `checks[${i}].options[${j}]`, false));
    if ((c.options || []).length < 3) E(`checks[${i}]: need 3+ options`);
    if (!(c.answer >= 0 && c.answer < (c.options || []).length)) E(`checks[${i}]: answer out of range`);
  });
  if ((lab.checks || []).length < 5) E('need at least 5 checks');
  const answers = (lab.checks || []).map((c) => c.answer); if (answers.length >= 5 && new Set(answers).size === 1) W('every check has the same answer index');
  (lab.flashcards || []).forEach((c, i) => { uniq(c.id, `flashcards[${i}]`); bi(c.front, `flashcards[${i}].front`); bi(c.back, `flashcards[${i}].back`); });
  if ((lab.flashcards || []).length < 6) E('need at least 6 flashcards');
  (lab.links || []).forEach((l, i) => link(l, `links[${i}]`));
  const n101 = (lab.links || []).filter((l) => l.kind === '101').length; const nEx = (lab.links || []).filter((l) => l.kind === 'exam').length;
  if (n101 < 2) E(`need at least 2 links to Databricks 101 lessons (have ${n101})`);
  if (nEx < 2) E(`need at least 2 links to exam lessons (have ${nEx})`);
  (lab.services || []).forEach((s) => { if (!services.has(s)) E(`services: unknown id ${s}`); });
  (lab.sources || []).forEach((s, i) => { if (!s.title || !/^https?:\/\//.test(s.url || '')) E(`sources[${i}]: needs title and http(s) url`); });

  errors += errs.length; warnings += warns.length;
  console.log(`${errs.length ? '✗' : '✓'} ${labId}: ${(lab.parts || []).length} parts, ${steps} steps, ${(lab.exercises || []).length} exercises, ${(lab.checks || []).length} checks, ${(lab.flashcards || []).length} cards, ${n101}+${nEx} links${errs.length ? `, ${errs.length} errors` : ''}${warns.length ? `, ${warns.length} warnings` : ''}`);
  errs.slice(0, 40).forEach((m) => console.log(`    error: ${m}`)); if (errs.length > 40) console.log(`    … ${errs.length - 40} more`);
  warns.slice(0, 10).forEach((m) => console.log(`    warn: ${m}`));
}

if (!want.length) { console.log('No labs found in content/labs/'); process.exit(1); }
want.forEach(check);
console.log(errors ? `\n${errors} error(s)` : '\nAll labs valid');
process.exit(errors ? 1 : 0);
