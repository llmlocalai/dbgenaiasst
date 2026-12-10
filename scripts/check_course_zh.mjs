// Checks the Chinese translations of the course originals against the English cells.
// Layout: _private/course/zh/<courseId>/<fileId>.json = { "cells": { "<cell index>": "<translated cell source>" } }
// Usage: node scripts/check_course_zh.mjs [<courseId>/<fileId> ...]   (no args = every translation file)
import fs from 'node:fs';
import path from 'node:path';

const ROOT = '_private/course';
const CJK = /[一-鿿]/;
const courses = {};
const course = (cid) => (courses[cid] ??= JSON.parse(fs.readFileSync(path.join(ROOT, `course-${cid}.json`), 'utf8')));
const tags = (s) => (s.match(/<\/?[a-zA-Z][a-zA-Z0-9-]*/g) || []).map((t) => t.toLowerCase()).join(' ');
const heads = (s) => (s.match(/^#{1,6}\s/gm) || []).length;
const fences = (s) => (s.match(/```/g) || []).length;
const visible = (s) => s.replace(/<[^>]+>/g, ' ').replace(/`[^`]*`/g, ' ').replace(/https?:\S+/g, ' ');
// Code: only comments may change. A line is either identical, or identical up to its comment marker.
function codeOk(en, zh, lang) {
  const a = en.split('\n'); const b = zh.split('\n');
  if (a.length !== b.length) return `line count ${a.length} vs ${b.length}`;
  const mark = lang === 'sql' ? '--' : '#';
  for (let i = 0; i < a.length; i++) {
    if (a[i] === b[i]) continue;
    const ia = a[i].indexOf(mark); const ib = b[i].indexOf(mark);
    if (ia < 0 || ib < 0 || a[i].slice(0, ia) !== b[i].slice(0, ib)) return `line ${i + 1} changed outside a comment`;
  }
  return null;
}

let files = process.argv.slice(2);
if (!files.length) files = fs.existsSync(path.join(ROOT, 'zh')) ? fs.readdirSync(path.join(ROOT, 'zh')).flatMap((cid) => fs.readdirSync(path.join(ROOT, 'zh', cid)).map((f) => `${cid}/${f.replace(/\.json$/, '')}`)) : [];
let errors = 0;
for (const key of files) {
  const [cid, fid] = key.split('/');
  const errs = [];
  const f = course(cid).files.find((x) => x.id === fid);
  if (!f) { console.log(`✗ ${key}: no such file in course-${cid}.json`); errors++; continue; }
  let tr;
  try { tr = JSON.parse(fs.readFileSync(path.join(ROOT, 'zh', cid, `${fid}.json`), 'utf8')).cells; } catch (e) { console.log(`✗ ${key}: ${e.message}`); errors++; continue; }
  let need = 0; let have = 0;
  f.cells.forEach((c, i) => {
    const z = tr[String(i)];
    const wants = c.t === 'md' ? visible(c.src).split(/\s+/).filter((w) => /[a-z]/i.test(w)).length >= 3 : /(^|\s)(#|--)\s*\S/m.test(c.src) && /[a-z]{3}/i.test((c.src.match(/(#|--).*$/gm) || []).join(' '));
    if (wants) need++;
    if (z == null) { if (wants && c.t === 'md') errs.push(`cell ${i}: markdown not translated`); return; }
    have++;
    if (c.t === 'md') {
      if (tags(c.src) !== tags(z)) errs.push(`cell ${i}: HTML tags differ`);
      if (heads(c.src) !== heads(z)) errs.push(`cell ${i}: heading count differs`);
      if (fences(c.src) !== fences(z)) errs.push(`cell ${i}: code fences differ`);
      if (wants && !CJK.test(z)) errs.push(`cell ${i}: no Chinese text`);
    } else {
      const m = codeOk(c.src, z, c.lang); if (m) errs.push(`cell ${i}: ${m}`);
    }
  });
  Object.keys(tr).forEach((k) => { if (!f.cells[Number(k)]) errs.push(`cell ${k}: index out of range`); });
  errors += errs.length;
  console.log(`${errs.length ? '✗' : '✓'} ${key}: ${have} cells translated, ${need} needed${errs.length ? `, ${errs.length} errors` : ''}`);
  errs.slice(0, 25).forEach((e) => console.log(`    ${e}`));
}
console.log(errors ? `\n${errors} error(s)` : '\nAll translations valid');
process.exit(errors ? 1 : 0);
