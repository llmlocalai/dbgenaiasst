'use client';
import Link from 'next/link';
import { motion } from 'motion/react';
import type { Blueprint, LessonMeta } from '@/lib/types';
import type { Outline } from '@/lib/content';
import { useGame, levelOf, today } from '@/lib/store';
import { useHydrated } from '@/lib/useHydrated';
import { T, useLang, pick } from '@/lib/i18n';
import { WORLDS } from '@/lib/worlds';
import { masteryBy, readiness, type QMeta } from '@/lib/analytics';
import { questsFor } from '@/lib/quests';
import { Ring, Bar } from './ui';
import LearningPath from './LearningPath';

export default function HomeClient({ outline, lessons, index, cards, exam }: { outline: Outline; lessons: LessonMeta[]; index: QMeta[]; cards: string[]; exam: Blueprint['exam'] }) {
  const h = useHydrated();
  const s = useGame();
  const lang = useLang();
  const items = h ? s.items : {};
  const by = masteryBy(index, items, 'task');
  const byD = masteryBy(index, items, 'domain');
  const rd = readiness(index, items, h ? s.exams : []);
  const lv = levelOf(h ? s.xp : 0);
  const due = h ? s.dueIds(cards).filter((id) => s.srs[id]).length : 0;
  const daysLeft = h ? Math.max(0, Math.ceil((Date.parse(s.examDate) - Date.now()) / 864e5)) : null;
  // Quests depend on the visitor's local date, so they are chosen after hydration (the page is prerendered on another day).
  const quests = h ? questsFor(today()) : [];
  const claimed = h ? s.claimed[today()] ?? [] : [];

  // Continue: most recently visited lesson, else the first lesson not yet started.
  const visited = h ? Object.entries(s.lessons).sort((a, b) => (b[1].visitedAt ?? 0) - (a[1].visitedAt ?? 0))[0]?.[0] : undefined;
  const next = lessons.find((l) => l.id === visited) ?? lessons.find((l) => !(h && s.lessons[l.id]?.read.length)) ?? lessons[0];
  const weak = Object.entries(by).filter(([, m]) => m.n >= 3).sort((a, b) => a[1].acc - b[1].acc).slice(0, 3);
  const taskTitle = (id: string) => outline.flatMap((d) => d.tasks).find((t) => t.id === id)?.title;

  return (
    <div className="stack">
      <motion.section className="hero" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: .4 }}>
        <div className="row between" style={{ alignItems: 'flex-start', gap: 24 }}>
          <div style={{ flex: '1 1 420px' }}>
            <div className="eyebrow">Databricks Certified Generative AI Engineer Associate</div>
            <h1 style={{ marginTop: 10 }}><T v={{ en: `Welcome back, ${lv.en}.`, zh: `欢迎回来，${lv.zh}。` }} /></h1>
            <p className="muted" style={{ maxWidth: 620 }}>
              <T v={{ en: `${exam.questions} questions (${exam.scored} scored + ${exam.unscored} unscored) in ${exam.minutes} minutes across six exam sections, online proctored, no test aids. Learn each lesson, listen to the audio, train on original scenarios, then prove it in the simulator.`, zh: `${exam.questions} 道题（${exam.scored} 道计分 + ${exam.unscored} 道不计分），${exam.minutes} 分钟，覆盖六个考试部分，在线监考，不允许辅助材料。逐课学习、收听音频课，用原创场景题训练，再到模拟考试中检验。` }} />
            </p>
            <div className="row" style={{ marginTop: 16 }}>
              {next && <Link className="btn primary lg" href={`/learn/${next.id}/`}>▶ <T v={{ en: `Continue: Task ${next.id}`, zh: `继续：任务 ${next.id}` }} /></Link>}
              <Link className="btn lg" href="/practice/">🎯 <T v={{ en: 'Quick practice', zh: '快速练习' }} /></Link>
              <Link className="btn lg" href="/exam/">⏱️ <T v={{ en: 'Mock exam', zh: '模拟考试' }} /></Link>
            </div>
          </div>
          <div className="row" style={{ gap: 22 }}>
            <Ring value={rd.score ?? 0} size={138} stroke={11} color={rd.score != null && rd.score >= 0.8 ? 'var(--ok)' : 'var(--brand)'}>
              <div style={{ fontSize: rd.score == null ? '1rem' : '1.9rem', fontWeight: 850 }}>{rd.score == null ? '—' : `${Math.round(rd.score * 100)}%`}</div>
              <div className="tiny muted"><T v={{ en: 'Readiness', zh: '备考就绪度' }} /></div>
            </Ring>
            <div className="col" style={{ gap: 8 }}>
              <span className="chip"><T v={rd.label} /></span>
              <span className="tiny dim" style={{ maxWidth: 190 }}><T v={{ en: 'Estimate from your practice and mock data, not a Databricks exam score.', zh: '基于练习和模拟考试数据的估计，不是 Databricks 考试分数。' }} /></span>
              {daysLeft != null && <span className="pill">📅 <T v={{ en: `${daysLeft} days to exam`, zh: `距考试 ${daysLeft} 天` }} /></span>}
            </div>
          </div>
        </div>
      </motion.section>

      <LearningPath />

      <div className="grid g4">
        <div className="card"><div className="stat"><b>{h ? s.streak : 0}🔥</b><span><T v={{ en: 'Day streak', zh: '连续天数' }} /></span></div><div className="tiny dim" style={{ marginTop: 6 }}><T v={{ en: `Best ${h ? s.best : 0} · ${h ? s.freezes : 0} freeze(s)`, zh: `最佳 ${h ? s.best : 0} · 冻结卡 ${h ? s.freezes : 0}` }} /></div></div>
        <div className="card"><div className="stat"><b>{rd.answered}/{index.length}</b><span><T v={{ en: 'Questions seen', zh: '已练题目' }} /></span></div><div style={{ marginTop: 10 }}><Bar value={index.length ? rd.answered / index.length : 0} /></div></div>
        <div className="card"><div className="stat"><b>{due}</b><span><T v={{ en: 'Cards due', zh: '待复习卡片' }} /></span></div><Link className="tiny" style={{ color: 'var(--accent)' }} href="/flashcards/"><T v={{ en: 'Review now →', zh: '立即复习 →' }} /></Link></div>
        <div className="card"><div className="stat"><b>{h ? Object.keys(s.badges).length : 0}🏅</b><span><T v={{ en: 'Badges', zh: '徽章' }} /></span></div><Link className="tiny" style={{ color: 'var(--accent)' }} href="/progress/#badges"><T v={{ en: 'See all →', zh: '查看全部 →' }} /></Link></div>
      </div>

      <div className="section-title"><h2>⚔️ <T v={{ en: 'Daily quests', zh: '每日任务' }} /></h2><span className="tiny dim"><T v={{ en: 'Resets at midnight', zh: '每天零点刷新' }} /></span></div>
      <div className="grid g3">
        {quests.map((q) => {
          const v = h ? Math.min(q.goal, s.day.date === today() ? s.day[q.metric] : 0) : 0;
          const done = v >= q.goal; const got = claimed.includes(q.id);
          return (
            <div key={q.id} className="card glow" style={{ ['--g' as string]: done ? 'rgba(52,211,153,.18)' : 'rgba(124,140,255,.12)' }}>
              <div className="row between"><span style={{ fontSize: '1.5rem' }}>{q.icon}</span><span className="chip">+{q.xp} XP</span></div>
              <h3 style={{ marginTop: 10 }}><T v={q.title} /></h3>
              <Bar value={v / q.goal} color={done ? 'var(--ok)' : undefined} />
              <div className="row between" style={{ marginTop: 10 }}>
                <span className="tiny muted">{q.metric === 'seconds' ? `${Math.floor(v / 60)}/${q.goal / 60} min` : `${v}/${q.goal}`}</span>
                {got ? <span className="chip ok">✓ <T v={{ en: 'Claimed', zh: '已领取' }} /></span>
                  : done ? <button className="btn primary sm" onClick={() => s.claimQuest(q.id, q.xp)}><T v={{ en: 'Claim', zh: '领取' }} /></button>
                    : <Link className="btn sm" href={q.href}><T v={{ en: 'Go', zh: '前往' }} /></Link>}
              </div>
            </div>
          );
        })}
      </div>

      <div className="section-title"><h2>🌍 <T v={{ en: `${outline.length} exam domains`, zh: `${outline.length} 个考试领域` }} /></h2><Link className="btn ghost sm" href="/roadmap/"><T v={{ en: 'Open roadmap →', zh: '打开路线图 →' }} /></Link></div>
      <div className="grid g3">
        {outline.map((d, i) => {
          const w = WORLDS[d.id]; const m = byD[d.id];
          const read = d.tasks.filter((t) => h && s.lessons[t.id]?.read.length).length;
          return (
            <motion.div key={d.id} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: .05 * i }}>
              <Link href={`/world/${d.id}/`} className={`world w-${d.id}`} style={{ height: '100%' }}>
                <div className="w-orb" />
                <div className="row between"><div className="w-icon">{w.icon}</div><span className="chip dchip" style={{ ['--c' as string]: w.color }}>{d.id} · {d.weight}%</span></div>
                <h3 style={{ margin: 0 }}><T v={w.name} /></h3>
                <p className="small muted" style={{ margin: 0 }}><T v={d.title} /></p>
                <div style={{ marginTop: 'auto' }}>
                  <div className="row between tiny muted"><span><T v={{ en: `${read}/${d.tasks.length} tasks opened`, zh: `已开启 ${read}/${d.tasks.length} 个任务` }} /></span><span>{m?.n ? `${Math.round(m.raw * 100)}%` : '—'}</span></div>
                  <Bar value={m ? m.coverage : 0} color={w.color} />
                </div>
              </Link>
            </motion.div>
          );
        })}
      </div>

      <div className="grid g2" style={{ marginTop: 26 }}>
        <div className="card">
          <h3>🎯 <T v={{ en: 'Focus next', zh: '下一步重点' }} /></h3>
          {weak.length ? weak.map(([t, m]) => (
            <Link key={t} href={`/practice/?task=${t}`} className="row between" style={{ padding: '10px 0', borderBottom: '1px solid var(--border)' }}>
              <span><b>{t}</b> <span className="muted small">{pick(taskTitle(t), lang)}</span></span><span className="chip bad">{Math.round(m.raw * 100)}%</span>
            </Link>
          )) : <p className="muted small"><T v={{ en: 'Answer a few questions in each domain and your weakest tasks will appear here with a one-click drill.', zh: '在每个领域回答几道题后，最薄弱的任务会显示在这里，可一键强化练习。' }} /></p>}
        </div>
        <div className="card">
          <h3>🧭 <T v={{ en: 'How to use this platform', zh: '如何使用本平台' }} /></h3>
          <ol className="small muted" style={{ paddingLeft: 18, margin: 0, lineHeight: 1.9 }}>
            <li><T v={{ en: 'Learn a task: read sections, study the diagram and traps, listen to the audio lesson.', zh: '学习一个任务：阅读小节，研究架构图和常见陷阱，收听音频课。' }} /></li>
            <li><T v={{ en: 'Lock it in: knowledge checks, matching game, and spaced-repetition flashcards.', zh: '巩固记忆：知识检查、配对游戏和间隔重复抽认卡。' }} /></li>
            <li><T v={{ en: 'Train: scenario questions with per-option explanations; drill weak tasks.', zh: '训练：带逐项解析的场景题，专项强化薄弱任务。' }} /></li>
            <li><T v={{ en: `Prove it: full ${exam.questions}-question, ${exam.minutes}-minute timed mock with domain analysis.`, zh: `检验：${exam.questions} 题、${exam.minutes} 分钟的完整限时模拟考试，附领域分析。` }} /></li>
            <li><T v={{ en: 'Stuck? Ask the AI tutor to explain at your depth.', zh: '遇到困难？请 AI 导师按你的水平讲解。' }} /></li>
          </ol>
        </div>
      </div>
    </div>
  );
}
