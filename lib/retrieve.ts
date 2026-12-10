// Server-only keyword retrieval over lessons, glossary and services. Used to ground the AI tutor
// and as the offline fallback when no Anthropic credentials are configured.
import { glossary, labs, lessons, services } from './content';
import type { Bi } from './types';

export interface Doc { id: string; kind: 'section' | 'keypoint' | 'trap' | 'term' | 'service'; task?: string; title: Bi; text: Bi; link: string }
let docs: Doc[] | null = null;
let df: Map<string, number> | null = null;

const STOP = new Set('the a an and or of to in on for with is are be by as at it this that which what how why when use using from your you can does do i me my vs versus between'.split(' '));
export function tokens(s: string): string[] {
  const out: string[] = [];
  const lower = s.toLowerCase();
  for (const w of lower.match(/[a-z0-9][a-z0-9.+-]*/g) ?? []) if (w.length > 1 && !STOP.has(w)) out.push(w);
  const han = lower.match(/[一-鿿]+/g) ?? [];
  for (const run of han) for (let i = 0; i < run.length - 1; i++) out.push(run.slice(i, i + 2));
  return out;
}

function build() {
  if (docs) return docs;
  const d: Doc[] = [];
  for (const l of lessons()) {
    for (const s of l.sections) d.push({ id: `${l.id}#${s.id}`, kind: 'section', task: l.id, title: s.heading, text: s.body, link: `/learn/${l.id}/` });
    l.keyPoints.forEach((k, i) => d.push({ id: `${l.id}#kp${i}`, kind: 'keypoint', task: l.id, title: { en: `Key point · ${l.id}`, zh: `要点 · ${l.id}` }, text: k, link: `/learn/${l.id}/` }));
    l.traps.forEach((k, i) => d.push({ id: `${l.id}#trap${i}`, kind: 'trap', task: l.id, title: { en: `Exam trap · ${l.id}`, zh: `考试陷阱 · ${l.id}` }, text: k, link: `/learn/${l.id}/` }));
  }
  // Hands-on labs: concepts and worked steps, so the tutor can point at runnable examples.
  for (const l of labs()) {
    for (const c of l.concepts) d.push({ id: `${l.id}#${c.id}`, kind: 'section', title: c.heading, text: c.body, link: `/labs/${l.id}/` });
    for (const p of l.parts) for (const st of p.steps) d.push({ id: `${l.id}#${st.id}`, kind: 'section', title: { en: `Lab ${l.id.slice(1)} · ${st.title.en}`, zh: `实验 ${l.id.slice(1)} · ${st.title.zh}` }, text: { en: `${st.explain.en} ${st.pitfall?.en ?? ''}`, zh: `${st.explain.zh} ${st.pitfall?.zh ?? ''}` }, link: `/labs/${l.id}/?tab=worked#${st.id}` });
  }
  for (const t of glossary()) d.push({ id: `term:${t.id}`, kind: 'term', title: t.term, text: t.def, link: `/glossary/?q=${encodeURIComponent(t.term.en)}` });
  for (const s of services()) d.push({ id: `svc:${s.id}`, kind: 'service', title: { en: s.name, zh: s.zh || s.name }, text: { en: `${s.summary.en} Use when: ${s.useWhen.en} Not when: ${s.notWhen.en}`, zh: `${s.summary.zh} 适用：${s.useWhen.zh} 不适用：${s.notWhen.zh}` }, link: `/services/${s.id}/` });
  df = new Map();
  for (const x of d) for (const t of new Set(tokens(`${x.title.en} ${x.title.zh} ${x.text.en} ${x.text.zh}`))) df.set(t, (df.get(t) ?? 0) + 1);
  docs = d;
  return d;
}

export function retrieve(query: string, k = 5, task?: string): Doc[] {
  const d = build(); const q = [...new Set(tokens(query))];
  if (!q.length) return task ? d.filter((x) => x.task === task).slice(0, k) : [];
  const N = d.length;
  const scored = d.map((x) => {
    const title = tokens(`${x.title.en} ${x.title.zh}`); const body = tokens(`${x.text.en} ${x.text.zh}`);
    let s = 0;
    for (const t of q) {
      const idf = Math.log(1 + N / (1 + (df!.get(t) ?? 0)));
      const tf = body.filter((b) => b === t).length;
      if (tf) s += idf * (1 + Math.log(tf));
      if (title.includes(t)) s += idf * 1.5;
    }
    if (task && x.task === task) s *= 1.4;
    return { x, s };
  });
  return scored.filter((a) => a.s > 0).sort((a, b) => b.s - a.s).slice(0, k).map((a) => a.x);
}
