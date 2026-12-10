'use client';
// The four-step learning path shown on the home page: how the sections fit together and which order to take them in.
import Link from 'next/link';
import { T } from '@/lib/i18n';
import type { Bi } from '@/lib/types';

const STEPS: { href: string; ico: string; title: Bi; what: Bi }[] = [
  { href: '/101/', ico: '🧱', title: { en: 'Databricks 101', zh: 'Databricks 入门 101' }, what: { en: '10 lessons: the workspace, feature by feature', zh: '10 节课：逐项认识工作区功能' } },
  { href: '/learn/', ico: '📘', title: { en: 'Exam lessons', zh: '考试课程' }, what: { en: '18 lessons, one per official exam task', zh: '18 节课，每个官方考试任务一节' } },
  { href: '/labs/', ico: '🛠️', title: { en: 'Hands-on labs', zh: '动手实验室' }, what: { en: '16 worked labs from the Academy notebooks', zh: '16 个源自 Academy 笔记本的完整实验' } },
  { href: '/practice/', ico: '🎯', title: { en: 'Practice and mock exam', zh: '练习与模拟考试' }, what: { en: 'Scenario questions, then a timed mock', zh: '场景题练习，然后限时模拟考试' } },
];
const REF: { href: string; label: Bi }[] = [
  { href: '/services/', label: { en: 'Services', zh: '服务百科' } }, { href: '/glossary/', label: { en: 'Glossary', zh: '术语表' } },
  { href: '/map/', label: { en: 'Knowledge map', zh: '知识图谱' } }, { href: '/academy/', label: { en: 'Academy courses', zh: 'Academy 课程' } },
  { href: '/course/', label: { en: 'Course originals', zh: '课程原文' } }, { href: '/blueprint/', label: { en: 'Exam blueprint', zh: '考试蓝图' } },
];

export default function LearningPath() {
  return (
    <section className="card lpath" aria-labelledby="lpath-h">
      <div className="row between" style={{ alignItems: 'baseline' }}>
        <h2 id="lpath-h" style={{ margin: 0 }}>🧭 <T v={{ en: 'Your learning path', zh: '你的学习路径' }} /></h2>
        <span className="tiny dim"><T v={{ en: 'Each step links to the next: lessons ↔ labs ↔ practice.', zh: '每一步都与下一步互相链接：课程 ↔ 实验 ↔ 练习。' }} /></span>
      </div>
      <ol className="lpath-steps">
        {STEPS.map((s, i) => (
          <li key={s.href}>
            <Link href={s.href} className="lpath-step">
              <span className="lpath-n" aria-hidden>{i + 1}</span>
              <span className="col" style={{ gap: 2, minWidth: 0 }}>
                <b>{s.ico} <T v={s.title} /></b>
                <span className="small muted"><T v={s.what} /></span>
              </span>
            </Link>
          </li>
        ))}
      </ol>
      <div className="row tiny" style={{ gap: 6, marginTop: 12 }}>
        <span className="dim"><T v={{ en: 'Look things up anytime:', zh: '随时查阅：' }} /></span>
        {REF.map((r) => <Link key={r.href} href={r.href} className="chip">{r.href === '/course/' ? '🔒 ' : ''}<T v={r.label} /></Link>)}
      </div>
    </section>
  );
}
