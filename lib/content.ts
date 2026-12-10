// Server-only content loaders. Content is JSON under content/ (see docs/CONTENT-SPEC.md).
import fs from 'node:fs';
import path from 'node:path';
import academyData from '@/content/academy-links.json';
import type { Bi, Blueprint, Lab, LabLink, LabMeta, Lesson, LessonMeta, Question, Service, Term, Task, DomainId, VideoLesson, VideoMedia } from './types';

const dir = (...p: string[]) => path.join(process.cwd(), 'content', ...p);
const cache = new Map<string, unknown>();
function readJson<T>(file: string, fallback: T): T {
  if (cache.has(file)) return cache.get(file) as T;
  let v = fallback;
  try { v = JSON.parse(fs.readFileSync(file, 'utf8')) as T; } catch { /* missing or invalid file: fall back */ }
  cache.set(file, v);
  return v;
}
const listJson = (d: string) => { try { return fs.readdirSync(d).filter((f) => f.endsWith('.json')).sort(); } catch { return []; } };

export const blueprint = () => readJson<Blueprint>(dir('blueprint.json'), { domains: [] } as unknown as Blueprint);
export const allTasks = (): (Task & { domain: DomainId })[] => blueprint().domains.flatMap((d) => d.tasks.map((t) => ({ ...t, domain: d.id })));
export const taskById = (id: string) => allTasks().find((t) => t.id === id);

export function lesson(id: string): Lesson | null {
  const f = dir('lessons', `${id}.json`);
  return fs.existsSync(f) ? readJson<Lesson | null>(f, null) : null;
}
export function lessons(): Lesson[] {
  return allTasks().map((t) => lesson(t.id)).filter((l): l is Lesson => !!l);
}
export function lessonMetas(): LessonMeta[] {
  return lessons().map((l) => ({ id: l.id, domain: l.domain, title: l.title, summary: l.summary, sections: l.sections.length, cards: l.flashcards.length, podcast: l.podcast.length, services: l.services }));
}

function isValidQuestion(q: Question) {
  if (!q?.id || !q.stem?.en || !Array.isArray(q.options)) return false;
  const n = q.options.filter((o) => o.correct).length;
  return q.type === 'single' ? n === 1 : n >= 2 && n === q.pick;
}
export function questions(): Question[] {
  const key = '__questions';
  if (cache.has(key)) return cache.get(key) as Question[];
  const seen = new Set<string>();
  const out: Question[] = [];
  for (const f of listJson(dir('questions'))) {
    for (const q of readJson<Question[]>(dir('questions', f), [])) {
      if (!isValidQuestion(q) || seen.has(q.id)) continue;
      seen.add(q.id); out.push(q);
    }
  }
  cache.set(key, out);
  return out;
}

export function services(): Service[] {
  const key = '__services';
  if (cache.has(key)) return cache.get(key) as Service[];
  const out = listJson(dir('services')).flatMap((f) => readJson<Service[]>(dir('services', f), []));
  out.sort((a, b) => a.name.localeCompare(b.name));
  cache.set(key, out);
  return out;
}
export const serviceIds = () => readJson<[string, string, string][]>(dir('service-ids.json'), []);
export const glossary = () => readJson<Term[]>(dir('glossary.json'), []);

// Service id -> display name, available even before the encyclopedia is written.
export function serviceNames(): Record<string, string> {
  const m: Record<string, string> = {};
  for (const [id, name] of serviceIds()) m[id] = name;
  for (const s of services()) m[s.id] = s.name;
  return m;
}

// Light question index for client analytics and selection (no stems or answers).
export const qIndex = () => questions().map((q) => ({ id: q.id, domain: q.domain, task: q.task, skills: q.skills, difficulty: q.difficulty, kind: q.kind, type: q.type }));
// Domain/task tree without skill text, for navigation.
export const outline = () => blueprint().domains.map((d) => ({ id: d.id, weight: d.weight, title: d.title, tasks: d.tasks.map((t) => ({ id: t.id, title: t.title, skills: t.skills.length })) }));
export type Outline = ReturnType<typeof outline>;
// Every flashcard id with its task, for the global review queue.
export const cardIndex = () => lessons().flatMap((l) => l.flashcards.map((c) => ({ id: c.id, task: l.id })));

// Narrated video lessons and their media (YouTube ids are filled in content/video-youtube.json after upload).
export function videoLesson(id: string): VideoLesson | null {
  const f = dir('video', `${id}.json`);
  return fs.existsSync(f) ? readJson<VideoLesson | null>(f, null) : null;
}
export function videoMedia(id: string): VideoMedia {
  const yt = readJson<Record<string, { en?: string; zh?: string; both?: string }>>(dir('video-youtube.json'), {});
  const ch = readJson<Record<string, VideoMedia['chapters']>>(dir('video-chapters.json'), {});
  return { youtube: yt[id], chapters: ch[id] };
}

// Databricks 101 track: platform orientation lessons outside the exam blueprint (content/db101/).
export function lesson101(id: string): Lesson | null {
  const f = dir('db101', 'lessons', `${id}.json`);
  return fs.existsSync(f) ? readJson<Lesson | null>(f, null) : null;
}
export function lessons101(): Lesson[] {
  return listJson(dir('db101', 'lessons')).map((f) => lesson101(f.replace(/\.json$/, ''))).filter((l): l is Lesson => !!l);
}
export function video101(id: string): VideoLesson | null {
  const f = dir('db101', 'video', `${id}.json`);
  return fs.existsSync(f) ? readJson<VideoLesson | null>(f, null) : null;
}
export interface Finder101 { group: { en: string; zh: string }; items: { name: string; zh: string; lesson: string; anchor?: string; what: { en: string; zh: string }; formerly?: string }[] }
export const finder101 = () => readJson<Finder101[]>(dir('db101', 'finder.json'), []);

// Hands-on labs track (content/labs/), built from the Academy course notebooks. See docs/LABS.md.
export function lab(id: string): Lab | null {
  const f = dir('labs', `${id}.json`);
  return fs.existsSync(f) ? readJson<Lab | null>(f, null) : null;
}
export function labs(): Lab[] {
  return listJson(dir('labs')).map((f) => lab(f.replace(/\.json$/, ''))).filter((l): l is Lab => !!l);
}
export function labMetas(): LabMeta[] {
  return labs().map((l) => ({ id: l.id, course: l.course, title: l.title, summary: l.summary, minutes: l.minutes, level: l.level,
    steps: l.parts.reduce((n, p) => n + p.steps.length, 0), exercises: l.exercises.length, links: l.links, services: l.services }));
}

// Display labels for every link target a lab can point at: "101:b03", "101:b03#s-grants", "exam:4.2", "exam:4.2#ac1", "lab:h04", "service:ai-search".
export type LinkTitles = Record<string, Bi>;
export function linkTitles(): LinkTitles {
  const out: LinkTitles = {};
  lessons101().forEach((l, i) => {
    out[`101:${l.id}`] = { en: `Databricks 101 · Lesson ${i + 1}: ${l.title.en}`, zh: `Databricks 入门 101 · 第 ${i + 1} 课：${l.title.zh}` };
    for (const s of l.sections) out[`101:${l.id}#${s.id}`] = s.heading;
  });
  for (const l of lessons()) {
    out[`exam:${l.id}`] = { en: `Exam lesson ${l.id}: ${l.title.en}`, zh: `考试课程 ${l.id}：${l.title.zh}` };
    for (const s of l.sections) out[`exam:${l.id}#${s.id}`] = s.heading;
  }
  for (const l of labs()) out[`lab:${l.id}`] = { en: `Lab ${l.id.slice(1)}: ${l.title.en}`, zh: `实验 ${l.id.slice(1)}：${l.title.zh}` };
  for (const [id, name] of Object.entries(serviceNames())) out[`service:${id}`] = { en: name, zh: name };
  return out;
}

// Reverse index for lesson pages: which labs practise a given 101 or exam lesson.
export function labsFor(kind: LabLink['kind'], id: string): { id: string; title: Bi; why: Bi }[] {
  return labs().flatMap((l) => {
    const hit = [...l.links, ...l.parts.flatMap((p) => p.steps.flatMap((s) => s.links ?? []))].find((k) => k.kind === kind && k.id === id);
    return hit ? [{ id: l.id, title: l.title, why: hit.why }] : [];
  });
}

// Academy lessons (content/academy-links.json keys) behind each lab, so a learner can jump to the original course page.
const LAB_ACADEMY: Record<string, string[]> = {
  h01: ['5857:L1', '5857:L4'], h02: ['5857:L1', '5857:V1'], h03: ['5857:L2', '5857:V2'], h04: ['5857:L3', '5857:L2', '5857:L4'],
  h05: ['5856:L1', '5856:V1'], h06: ['5856:L1', '5856:V1'], h07: ['5856:L2', '5856:V2', '5856:V3'], h08: ['5856:L2', '5856:L3'],
  h09: ['5062:L1', '5062:V1', '5062:L2', '5062:L3', '5062:V2'], h10: ['5062:L4', '5062:V3', '5062:L5', '5062:V4'], h11: ['5062:L6', '5062:L5'],
  h12: ['5855:L1', '5855:V1'], h13: ['5855:L2', '5855:V2'], h14: ['5855:L3'], h15: ['5855:L3'], h16: ['5855:L4'],
};
export type LabAcademyRef = { key: string; title: Bi; kind: string; url: string; course: string; courseTitle: Bi; courseUrl: string };
export function labAcademy(l: Lab): LabAcademyRef[] {
  const d = academyData as unknown as { courses: Record<string, { title: Bi; url: string }>; lessons: Record<string, { course: string; title: Bi; kind: string; url: string }> };
  return (l.academy ?? LAB_ACADEMY[l.id] ?? []).flatMap((key) => {
    const x = d.lessons[key]; const c = x && d.courses[x.course];
    return x?.url && c ? [{ key, title: x.title, kind: x.kind, url: x.url, course: x.course, courseTitle: c.title, courseUrl: c.url }] : [];
  });
}
