// Receives the browser's event queue. Stores every event, grades answers on the server against
// the content answer key (the client's own "ok" is not trusted), and records submitted exams.
import { NextResponse } from 'next/server';
import { sql, ensureSchema, validId, dbConfigured } from '@/lib/db';
import { resolveSyncId } from '@/lib/auth';
import { questions } from '@/lib/content';

export const dynamic = 'force-dynamic';
interface Ev { id: string; at: number; type: string; ref?: string; payload?: Record<string, unknown> }
const TYPES = new Set(['answer', 'card', 'section', 'check', 'exam', 'podcast', 'match', 'tutor']);

let key: Map<string, { domain: string; task: string; correct: number[] }> | null = null;
function answerKey() {
  return (key ??= new Map(questions().map((q) => [q.id, { domain: q.domain, task: q.task, correct: q.options.flatMap((o, i) => (o.correct ? [i] : [])) }])));
}
const intList = (v: unknown) => (Array.isArray(v) ? v.filter((x): x is number => Number.isInteger(x) && x >= 0 && x < 8).slice(0, 8) : []);

export async function POST(req: Request) {
  if (!dbConfigured()) return NextResponse.json({ error: 'sync not configured' }, { status: 503 });
  const id = await resolveSyncId(req);
  if (!validId(id)) return NextResponse.json({ error: 'bad id' }, { status: 400 });
  const body = (await req.json().catch(() => null)) as { events?: unknown } | null;
  if (!body || !Array.isArray(body.events) || body.events.length > 500) return NextResponse.json({ error: 'bad body' }, { status: 400 });
  const evs = (body.events as Ev[]).filter((e) => e && typeof e.id === 'string' && e.id.length <= 64 && Number.isFinite(e.at) && TYPES.has(e.type));
  const events = evs.map((e) => ({ id: e.id, sync_id: id, at: Math.round(e.at), type: e.type, ref: typeof e.ref === 'string' ? e.ref.slice(0, 80) : null, payload: e.payload ?? null }));
  const k = answerKey();
  const answers = evs.filter((e) => e.type === 'answer' && e.ref && k.has(e.ref)).map((e) => {
    const a = k.get(e.ref!)!; const picks = [...new Set(intList(e.payload?.picks))].sort();
    const ok = picks.length === a.correct.length && picks.every((p, i) => p === a.correct[i]);
    const ms = Number(e.payload?.ms); const examId = e.payload?.examId;
    return { id: e.id, sync_id: id, at: Math.round(e.at), item_id: e.ref, domain: a.domain, task: a.task, source: String(e.payload?.source ?? 'practice').slice(0, 20), mock_id: typeof examId === 'string' ? examId.slice(0, 64) : null, picks, correct: a.correct, ok, ms: Number.isFinite(ms) ? Math.min(Math.round(ms), 2_147_000_000) : null };
  });
  const exams = evs.filter((e) => e.type === 'exam' && e.ref && e.payload).map((e) => {
    const p = e.payload!; const items = Array.isArray(p.items) ? p.items : [];
    let correct = 0; let scored = 0;
    for (const it of items as { id?: string; picks?: unknown; unscored?: boolean }[]) {
      const a = it?.id ? k.get(it.id) : undefined; if (!a || it.unscored) continue; scored++;
      const picks = [...new Set(intList(it.picks))].sort(); if (picks.length === a.correct.length && picks.every((x, i) => x === a.correct[i])) correct++;
    }
    return { id: e.ref!.slice(0, 64), sync_id: id, kind: String(p.kind ?? 'quick').slice(0, 10), title: String(p.title ?? '').slice(0, 120), at: Math.round(e.at), seconds: Number.isFinite(Number(p.seconds)) ? Math.round(Number(p.seconds)) : null, total: items.length, scored, correct, pct: scored ? correct / scored : 0, by_domain: p.byDomain ?? {}, items };
  });
  if (!events.length) return NextResponse.json({ ok: true, stored: 0 });
  await ensureSchema();
  const q = sql();
  await q`INSERT INTO dbg_learner_event (id, sync_id, at, type, ref, payload)
    SELECT id, sync_id, at, type, ref, payload FROM jsonb_to_recordset(${JSON.stringify(events)}::jsonb)
    AS x(id text, sync_id text, at bigint, type text, ref text, payload jsonb) ON CONFLICT (id) DO NOTHING`;
  if (answers.length) await q`INSERT INTO dbg_answer_attempt (id, sync_id, at, item_id, domain, task, source, mock_id, picks, correct, ok, ms)
    SELECT id, sync_id, at, item_id, domain, task, source, mock_id, picks, correct, ok, ms FROM jsonb_to_recordset(${JSON.stringify(answers)}::jsonb)
    AS x(id text, sync_id text, at bigint, item_id text, domain text, task text, source text, mock_id text, picks jsonb, correct jsonb, ok boolean, ms integer) ON CONFLICT (id) DO NOTHING`;
  if (exams.length) await q`INSERT INTO dbg_mock_attempt (id, sync_id, kind, title, at, seconds, total, scored, correct, pct, by_domain, items)
    SELECT id, sync_id, kind, title, at, seconds, total, scored, correct, pct, by_domain, items FROM jsonb_to_recordset(${JSON.stringify(exams)}::jsonb)
    AS x(id text, sync_id text, kind text, title text, at bigint, seconds integer, total integer, scored integer, correct integer, pct real, by_domain jsonb, items jsonb) ON CONFLICT (id) DO NOTHING`;
  return NextResponse.json({ ok: true, stored: events.length, graded: answers.length, exams: exams.length });
}
