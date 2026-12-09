// Mastery, coverage, readiness, and question selection. Pure functions over learner state + the question index.
import type { DomainId } from './types';
import type { ExamLog, ItemLog } from './store';

export interface QMeta { id: string; domain: DomainId; task: string; skills: string[]; difficulty: number; kind: string; type: string }
export const WEIGHTS: Record<DomainId, number> = { D1: 14, D2: 14, D3: 30, D4: 22, D5: 8, D6: 12 };

// Per-item evidence: the last answer counts most; history smooths it.
const itemScore = (l: ItemLog) => 0.6 * (l.lastOk ? 1 : 0) + 0.4 * (l.ok / Math.max(1, l.n));

export interface Mastery { n: number; bank: number; acc: number; raw: number; coverage: number }
function agg(ids: string[], items: Record<string, ItemLog>): Mastery {
  let n = 0; let s = 0;
  for (const id of ids) { const l = items[id]; if (l) { n++; s += itemScore(l); } }
  const prior = 0.5; const w = 4; // Beta-style shrinkage toward 50% until there is evidence.
  return { n, bank: ids.length, acc: (s + prior * w) / (n + w), raw: n ? s / n : 0, coverage: ids.length ? n / ids.length : 0 };
}
export function masteryBy(index: QMeta[], items: Record<string, ItemLog>, key: 'domain' | 'task') {
  const groups: Record<string, string[]> = {};
  for (const q of index) (groups[q[key]] ??= []).push(q.id);
  return Object.fromEntries(Object.entries(groups).map(([k, ids]) => [k, agg(ids, items)])) as Record<string, Mastery>;
}
export function skillMastery(index: QMeta[], items: Record<string, ItemLog>) {
  const groups: Record<string, string[]> = {};
  for (const q of index) for (const s of q.skills) (groups[s] ??= []).push(q.id);
  return Object.fromEntries(Object.entries(groups).map(([k, ids]) => [k, agg(ids, items)])) as Record<string, Mastery>;
}

export interface Readiness { score: number | null; practice: number; mock: number | null; answered: number; domainsWithData: number; label: { en: string; zh: string }; confidence: 'none' | 'low' | 'medium' | 'high' }
export function readiness(index: QMeta[], items: Record<string, ItemLog>, exams: ExamLog[]): Readiness {
  const by = masteryBy(index, items, 'domain');
  const answered = Object.keys(items).filter((id) => index.some((q) => q.id === id)).length;
  const domainsWithData = Object.values(by).filter((m) => m.n >= 5).length;
  let practice = 0; let tw = 0;
  for (const d of Object.keys(WEIGHTS) as DomainId[]) { const m = by[d]; if (!m) continue; practice += WEIGHTS[d] * m.acc; tw += WEIGHTS[d]; }
  practice = tw ? practice / tw : 0;
  const fulls = exams.filter((e) => e.kind === 'full').slice(-2);
  const mock = fulls.length ? fulls.reduce((a, e) => a + e.pct, 0) / fulls.length / 100 : null;
  const enough = answered >= 40 && domainsWithData >= 4;
  const score = enough ? (mock != null ? 0.5 * practice + 0.5 * mock : practice) : null;
  const confidence = !enough ? (answered ? 'low' : 'none') : answered >= 150 && mock != null ? 'high' : 'medium';
  const label = score == null ? { en: 'Not enough evidence yet', zh: '证据尚不充分' }
    : score < 0.6 ? { en: 'Building foundations', zh: '夯实基础阶段' }
      : score < 0.7 ? { en: 'Developing', zh: '持续提升阶段' }
        : score < 0.8 ? { en: 'Approaching readiness', zh: '接近就绪' }
          : { en: 'Strong readiness signal', zh: '就绪信号较强' };
  return { score, practice, mock, answered, domainsWithData, label, confidence };
}

// Seeded shuffle so a run can be resumed with the same order.
export function rng(seed: number) { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
export function shuffle<T>(a: T[], r: () => number = Math.random) { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; }

export type Mode = 'smart' | 'new' | 'missed' | 'all';
// Priority: unseen first, then missed, then items not seen for a while. Exposure is tracked per item (n, at).
export function selectQuestions(pool: QMeta[], items: Record<string, ItemLog>, count: number, mode: Mode, r: () => number = Math.random) {
  const now = Date.now();
  const filtered = pool.filter((q) => {
    const l = items[q.id];
    if (mode === 'new') return !l;
    if (mode === 'missed') return !!l && !l.lastOk;
    return true;
  });
  const prio = (q: QMeta) => {
    const l = items[q.id];
    if (mode === 'all') return r();
    if (!l) return 3 + r();
    if (!l.lastOk) return 2.4 + r();
    const days = (now - l.at) / 864e5;
    return Math.min(2, days / 10) + 0.5 / l.n + r() * 0.6;
  };
  // Round-robin across tasks so a set is not dominated by one topic.
  const byTask: Record<string, { q: QMeta; p: number }[]> = {};
  for (const q of filtered) (byTask[q.task] ??= []).push({ q, p: prio(q) });
  const queues = shuffle(Object.values(byTask).map((a) => a.sort((x, y) => y.p - x.p)), r);
  const out: QMeta[] = [];
  while (out.length < count && queues.some((x) => x.length)) for (const qu of queues) { const n = qu.shift(); if (n) out.push(n.q); if (out.length >= count) break; }
  return shuffle(out, r);
}

// Full mock blueprint: 45 scored split by official weights, plus 10 unscored (not identified to the learner until the review).
export const MOCK_SCORED: Record<DomainId, number> = { D1: 6, D2: 6, D3: 14, D4: 10, D5: 4, D6: 5 };
export const MOCK_UNSCORED: Record<DomainId, number> = { D1: 1, D2: 1, D3: 3, D4: 2, D5: 1, D6: 2 };
export function buildMock(pool: QMeta[], items: Record<string, ItemLog>, seed: number) {
  const r = rng(seed); const picked: { id: string; unscored: boolean }[] = [];
  for (const d of Object.keys(MOCK_SCORED) as DomainId[]) {
    const dom = pool.filter((q) => q.domain === d);
    const want = MOCK_SCORED[d] + MOCK_UNSCORED[d];
    const sel = selectQuestions(dom, items, Math.min(want, dom.length), 'smart', r);
    sel.forEach((q, i) => picked.push({ id: q.id, unscored: i >= MOCK_SCORED[d] }));
  }
  return shuffle(picked, r);
}
