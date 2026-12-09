// Coverage matrix: every official skill → lesson sections, flashcards, questions, services, sources.
import Link from 'next/link';
import { PageHead } from '@/components/PageHead';
import { T } from '@/lib/i18n';
import { WORLDS } from '@/lib/worlds';
import { blueprint, lessons, questions, serviceNames } from '@/lib/content';

export const metadata = { title: 'Exam blueprint & coverage' };
const cell = (n: number, min: number) => ({ color: n === 0 ? 'var(--bad)' : n < min ? 'var(--warn)' : 'var(--ok)', fontWeight: 700 });

export default function Page() {
  const bp = blueprint(); const ls = lessons(); const qs = questions(); const names = serviceNames();
  const byLesson = new Map(ls.map((l) => [l.id, l]));
  const totals = { skills: 0, covered: 0, q: qs.length, sections: ls.reduce((a, l) => a + l.sections.length, 0) };
  const rows = bp.domains.flatMap((d) => d.tasks.flatMap((t) => t.skills.map((s) => {
    const l = byLesson.get(t.id);
    const secs = l?.sections.filter((x) => x.skills.includes(s.id)) ?? [];
    const cards = l?.flashcards.filter((c) => c.skill === s.id).length ?? 0;
    const q = qs.filter((x) => x.skills.includes(s.id));
    const svcs = [...new Set(q.flatMap((x) => x.services))].slice(0, 5);
    const src = new Set([...secs.length ? l!.sources.map((x) => x.url) : [], ...q.flatMap((x) => x.sources.map((y) => y.url))]).size;
    totals.skills++; if (secs.length && q.length) totals.covered++;
    return { d, t, s, secs, cards, q: q.length, svcs, src };
  })));
  const e = bp.exam;
  return (
    <>
      <PageHead eyebrow={{ en: 'Traceability', zh: '可追溯性' }} title={{ en: 'Exam blueprint & coverage matrix', zh: '考试大纲与覆盖矩阵' }} sub={{ en: 'Parsed from the official Databricks exam guide (the controlling source). Each row is one official objective, traced to the lesson sections, flashcards, practice questions, features and sources that cover it.', zh: '解析自 Databricks 官方考试指南（权威来源）。每一行是一项官方目标，并追溯到覆盖它的课程小节、记忆卡、练习题、功能和来源。' }} />
      <div className="grid g4" style={{ marginBottom: 16 }}>
        <div className="card"><div className="stat"><b>{e.questions}</b><span><T v={{ en: `questions (${e.scored} scored + ${e.unscored} unscored)`, zh: `道题（${e.scored} 计分 + ${e.unscored} 不计分）` }} /></span></div></div>
        <div className="card"><div className="stat"><b>{e.minutes}</b><span><T v={{ en: 'minutes', zh: '分钟' }} /></span></div></div>
        <div className="card"><div className="stat"><b>${e.costUsd}</b><span><T v={{ en: 'registration fee · passing score not published', zh: '报名费 · 未公布及格分数' }} /></span></div></div>
        <div className="card"><div className="stat"><b>{totals.covered}/{totals.skills}</b><span><T v={{ en: `objectives with a lesson section and questions · ${totals.q} questions · ${totals.sections} sections`, zh: `项目标已有课程小节与练习题 · ${totals.q} 道题 · ${totals.sections} 个小节` }} /></span></div></div>
      </div>
      <div className="card small muted" style={{ marginBottom: 16 }}><T v={e.notes} /> <T v={{ en: `Source: ${bp.source.en} (retrieved ${bp.source.retrieved}).`, zh: `来源：${bp.source.zh}（获取于 ${bp.source.retrieved}）。` }} /></div>
      {bp.domains.map((d) => { const w = WORLDS[d.id]; return (
        <section key={d.id} className="card" style={{ marginBottom: 16, overflowX: 'auto' }}>
          <h2 style={{ color: w.color, marginTop: 0 }}>{w.icon} {d.id} · <T v={d.title} /> <span className="chip">{d.weight}%</span></h2>
          <table className="matrix">
            <thead><tr>
              <th><T v={{ en: 'Objective', zh: '目标' }} /></th><th><T v={{ en: 'Sections', zh: '小节' }} /></th><th><T v={{ en: 'Cards', zh: '抽认卡' }} /></th>
              <th><T v={{ en: 'Questions', zh: '题目' }} /></th><th><T v={{ en: 'Features (from questions)', zh: '涉及功能（来自题目）' }} /></th><th><T v={{ en: 'Sources', zh: '来源' }} /></th>
            </tr></thead>
            <tbody>
              {d.tasks.map((t) => [
                <tr key={t.id} className="task-row"><td colSpan={6}><Link href={`/learn/${t.id}/`}><b>{t.id}</b> <T v={t.title} /></Link></td></tr>,
                ...rows.filter((r) => r.t.id === t.id).map((r) => (
                  <tr key={r.s.id}>
                    <td><b>{r.s.id}</b> <T v={r.s.text} /></td>
                    <td style={cell(r.secs.length, 1)}>{r.secs.length}</td>
                    <td style={cell(r.cards, 1)}>{r.cards}</td>
                    <td style={cell(r.q, 2)}><Link href={`/practice/?task=${t.id}`}>{r.q}</Link></td>
                    <td>{r.svcs.map((x) => <Link key={x} className="chip" href={`/services/${x}/`} style={{ margin: 2 }}>{names[x] ?? x}</Link>)}</td>
                    <td>{r.src}</td>
                  </tr>
                )),
              ])}
            </tbody>
          </table>
        </section>); })}
      <p className="tiny dim"><T v={{ en: 'Green = covered; amber = thin (fewer than 1 section/card or 2 questions); red = missing. Supplementary material (not an exam requirement) is labelled inside lessons.', zh: '绿色 = 已覆盖；琥珀色 = 偏少（少于 1 个小节/卡片或 2 道题）；红色 = 缺失。补充材料（非考试要求）在课程中单独标注。' }} /></p>
    </>
  );
}
