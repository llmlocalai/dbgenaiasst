// Server-only loader for the private course viewer (/course): the learner's own Academy notebook exports,
// converted by scripts/build_course.mjs. The material is © Databricks, so it is never committed in readable form:
// locally it is read from _private/course/ (gitignored, with Chinese in _private/course/zh/); on the live site from
// private/course.enc (AES-256-GCM, made by scripts/pack_course.mjs, key derived from the COURSE_KEY env var).
// Pages are only shown after the username (COURSE_ALLOWED_LOGINS) + password (COURSE_KEY) sign-in.
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { marked } from 'marked';
import academyData from '@/content/academy-links.json';
import { currentUser } from './auth';
import { hasCourseCookie } from './courseAuth';
import { labs } from './content';
import type { Bi, LabLink } from './types';

export type CellT = { t: 'md' | 'code'; lang?: string; src: string; title?: string; out?: string; zh?: string };
export type CourseFile = { id: string; name: string; rel: string; kind: string; notebook: boolean; cells: CellT[] };
export type CourseIndex = { built: string; courses: { id: string; title: Bi; files: (Omit<CourseFile, 'cells'> & { cells: number })[] }[] };
type Bundle = { index: CourseIndex; courses: Record<string, { files: CourseFile[] }> };

const LOCAL = path.join(process.cwd(), '_private', 'course');
const PACK = path.join(process.cwd(), 'private', 'course.enc');
let bundle: Bundle | null | undefined;

function readLocal(): Bundle | null {
  if (!fs.existsSync(path.join(LOCAL, 'index.json'))) return null;
  const index = JSON.parse(fs.readFileSync(path.join(LOCAL, 'index.json'), 'utf8')) as CourseIndex;
  const courses: Bundle['courses'] = {};
  for (const c of index.courses) {
    const data = JSON.parse(fs.readFileSync(path.join(LOCAL, `course-${c.id}.json`), 'utf8')) as { files: CourseFile[] };
    for (const f of data.files) {
      const zf = path.join(LOCAL, 'zh', c.id, `${f.id}.json`);
      if (!fs.existsSync(zf)) continue;
      try {
        const tr = (JSON.parse(fs.readFileSync(zf, 'utf8')) as { cells: Record<string, string> }).cells || {};
        for (const [i, z] of Object.entries(tr)) if (f.cells[Number(i)]) f.cells[Number(i)].zh = z;
      } catch { /* a translation still being written */ }
    }
    courses[c.id] = data;
  }
  return { index, courses };
}
function readPack(): Bundle | null {
  const key = process.env.COURSE_KEY;
  if (!key || !fs.existsSync(PACK)) return null;
  try {
    const buf = fs.readFileSync(PACK);
    if (buf.subarray(0, 4).toString() !== 'DBC2') return null;
    // Same scrypt parameters as scripts/pack_course.mjs. Runs once per server instance.
    const k = crypto.scryptSync(key.trim(), buf.subarray(4, 20), 32, { N: 2 ** 17, r: 8, p: 1, maxmem: 256 * 1024 * 1024 });
    const d = crypto.createDecipheriv('aes-256-gcm', k, buf.subarray(20, 32));
    d.setAuthTag(buf.subarray(32, 48));
    return JSON.parse(zlib.gunzipSync(Buffer.concat([d.update(buf.subarray(48)), d.final()])).toString('utf8')) as Bundle;
  } catch (e) { console.error('course pack could not be opened', e); return null; }
}
// Local data is re-read in development so new translations show up without a restart.
function data(): Bundle | null {
  if (process.env.NODE_ENV === 'development') return readLocal() ?? readPack();
  if (bundle === undefined) bundle = readLocal() ?? readPack();
  return bundle;
}
export const courseIndex = () => data()?.index ?? null;
export function courseFile(cid: string, fid: string): CourseFile | null {
  return data()?.courses[cid]?.files.find((f) => f.id === fid) ?? null;
}

// Who may open the originals: the username (COURSE_ALLOWED_LOGINS) + password (COURSE_KEY) sign-in, or a GitHub login listed in
// COURSE_ALLOWED_LOGINS. Local dev is always allowed.
export type Access = { ok: true; via: 'dev' | 'password' | 'github' } | { ok: false; reason: 'signin' | 'denied' | 'missing' };
export async function courseAccess(): Promise<Access> {
  if (!courseIndex()) return { ok: false, reason: 'missing' };
  if (process.env.NODE_ENV === 'development') return { ok: true, via: 'dev' };
  if (await hasCourseCookie()) return { ok: true, via: 'password' };
  const list = (process.env.COURSE_ALLOWED_LOGINS || '').split(',').map((s) => s.trim().toLowerCase()).filter(Boolean);
  const u = await currentUser();
  if (!u) return { ok: false, reason: 'signin' };
  return list.includes(u.login.toLowerCase()) ? { ok: true, via: 'github' } : { ok: false, reason: 'denied' };
}

// Markdown cells keep the course's own HTML (tables, callouts, diagrams). Scripts and event handlers are stripped.
const clean = (html: string) => html.replace(/<script[\s\S]*?<\/script>/gi, '').replace(/\son\w+\s*=\s*("[^"]*"|'[^']*')/gi, '').replace(/javascript:/gi, '');
function mdRaw(src: string) {
  const html = marked.parse(src.replace(/\$\.\/([^)\s]+)/g, '#'), { async: false, gfm: true }) as string;
  // Course markdown writes entities inside backticks (`&lt;catalog&gt;`); undo the double escape marked adds there.
  return html.replace(/&amp;(lt|gt|amp|quot|#39);/g, '&$1;');
}
export function mdToHtml(src: string) { return clean(mdRaw(src)); }

// Cells with the course's own interactive diagrams (<script>) run in a sandboxed iframe: their scripts work,
// but the frame has no access to the app, its cookies or storage. It reports its height so it fits its content.
export const isInteractive = (src: string) => /<script[\s>]/i.test(src);
export function interactiveDoc(src: string, id: string) {
  const resize = `<script>(function(){var p=function(){parent.postMessage({nbFrame:${JSON.stringify(id)},h:document.documentElement.scrollHeight},"*")};window.addEventListener("load",p);new ResizeObserver(p).observe(document.documentElement);setTimeout(p,300);setTimeout(p,1500);document.addEventListener("click",function(){setTimeout(p,60)});})();</script>`;
  const css = 'body{margin:0;padding:12px;font:15px/1.6 system-ui,-apple-system,"Segoe UI",sans-serif;color:#1d2433;background:#fff}img,svg{max-width:100%;height:auto}code{background:#f1f3f7;padding:1px 4px;border-radius:4px}pre{overflow:auto}';
  return `<!doctype html><html><head><meta charset="utf-8"><base target="_blank"><style>${css}</style></head><body>${mdRaw(src)}${resize}</body></html>`;
}

const norm = (s: string) => s.toLowerCase().replace(/\.(py|sql)$/, '').replace(/[^a-z0-9]+/g, ' ').trim();
// Labs that rebuild this notebook (from each lab's course.notebooks list).
export function aidsFor(cid: string, name: string) {
  const n = norm(name);
  return labs().filter((l) => l.course.id === cid && l.course.notebooks.some((x) => { const m = norm(x); return m && (n === m || n.startsWith(m) || m.startsWith(n)); }))
    .map((l) => ({ id: l.id, title: l.title, links: l.links.filter((k: LabLink) => k.kind === '101' || k.kind === 'exam') }));
}

// The matching page in the online Academy course, by title.
export function academyFor(cid: string, name: string): { url: string; title: Bi; kind: string } | null {
  const d = academyData as unknown as { lessons: Record<string, { course: string; title: Bi; kind: string; url: string }> };
  const n = norm(name);
  const hit = Object.values(d.lessons).find((x) => x.course === cid && x.url && ['lecture', 'demo'].includes(x.kind) && (() => {
    const t = norm(x.title.en.replace(/^Demo\s*:\s*/i, '')); return t.length > 8 && n.includes(t);
  })());
  return hit ? { url: hit.url, title: hit.title, kind: hit.kind } : null;
}

// Headings for the in-page table of contents.
export function headings(f: CourseFile) {
  const out: { cell: number; level: number; text: string }[] = [];
  f.cells.forEach((c, i) => {
    if (c.t !== 'md') return;
    for (const m of c.src.matchAll(/^(#{1,3})\s+(.+)$/gm)) out.push({ cell: i, level: m[1].length, text: m[2].replace(/<[^>]+>/g, '').replace(/[*`]/g, '').trim() });
  });
  return out;
}

// Viewer URL for a notebook named in a lab's course.notebooks list.
export function notebookHref(cid: string, name: string): string {
  const n = norm(name);
  const f = courseIndex()?.courses.find((c) => c.id === cid)?.files.find((x) => { const m = norm(x.name); return m === n || m.startsWith(n) || n.startsWith(m); });
  const slug = name.toLowerCase().replace(/\.(py|sql|ipynb)$/, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 70);
  return `/course/${cid}/${f?.id ?? slug}/`;
}
