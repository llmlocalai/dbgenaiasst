import Link from 'next/link';
import { PageHead } from '@/components/PageHead';
import CourseGate, { CourseSession } from '@/components/CourseGate';
import { T } from '@/lib/i18n';
import { aidsFor, courseAccess, courseIndex } from '@/lib/course';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Course originals', robots: { index: false, follow: false } };

const GROUPS: { kinds: string[]; label: { en: string; zh: string } }[] = [
  { kinds: ['agenda'], label: { en: 'Overview and agenda', zh: '概览与课程安排' } },
  { kinds: ['lecture', 'demo', 'lab', 'appendix'], label: { en: 'Lectures, demos and labs', zh: '讲座、演示与实验' } },
  { kinds: ['notes'], label: { en: 'Your own notes', zh: '你的笔记' } },
  { kinds: ['app'], label: { en: 'Agent app source', zh: '智能体应用源码' } },
  { kinds: ['config'], label: { en: 'Configuration files', zh: '配置文件' } },
  { kinds: ['setup', 'info', 'other'], label: { en: 'Classroom setup and helpers', zh: '课堂环境初始化与辅助代码' } },
];
const ICON: Record<string, string> = { agenda: '🗒️', lecture: '📑', demo: '🎬', lab: '🧪', appendix: '📎', notes: '✍️', app: '🧩', config: '⚙️', setup: '🔧', info: 'ℹ️', other: '📄' };

export default async function CoursePage() {
  const acc = await courseAccess();
  const idx = courseIndex();
  return (
    <>
      <PageHead eyebrow={{ en: 'Course originals · private', zh: '课程原文 · 仅限本人' }} title={{ en: 'The original notebooks, cell by cell', zh: '原始笔记本，逐个单元格呈现' }}
        sub={{ en: 'Every notebook, note, guide and setup file from your DBNov2026 folder, rendered in course order. Each one links to the hands-on lab that explains it and, through the lab, to the Databricks 101 and exam lessons.', zh: '你 DBNov2026 文件夹中的每个笔记本、笔记、指南和初始化文件，按课程顺序呈现。每一项都链接到讲解它的动手实验，并经由实验链接到 Databricks 入门 101 和考试课程。' }} />
      {acc.ok && idx && <CourseSession via={acc.via} />}
      {!acc.ok || !idx ? <CourseGate reason={acc.ok ? 'missing' : acc.reason} /> : <div className="col" style={{ gap: 18 }}>
        {idx.courses.map((c) => (
          <div key={c.id} className="card pad-lg">
            <h2 style={{ marginTop: 0 }}>🎓 {c.id} · <T v={c.title} /></h2>
            {GROUPS.map((g) => {
              const fs = c.files.filter((f) => g.kinds.includes(f.kind)); if (!fs.length) return null;
              const big = g.kinds.includes('lecture') || g.kinds.includes('agenda') || g.kinds.includes('notes');
              return big ? (
                <div key={g.label.en} className="col" style={{ gap: 6, marginTop: 12 }}>
                  <div className="eyebrow"><T v={g.label} /></div>
                  {fs.map((f) => {
                    const aids = aidsFor(c.id, f.name);
                    return (
                      <div key={f.id} className="kp" style={{ alignItems: 'flex-start' }}>
                        <span className="n">{ICON[f.kind]}</span>
                        <span className="col" style={{ gap: 2, minWidth: 0 }}>
                          <Link href={`/course/${c.id}/${f.id}/`}><b>{f.name}</b></Link>
                          <span className="tiny muted">{f.cells} <T v={{ en: 'cells', zh: '个单元格' }} />{aids.length > 0 && <> · 🛠️ {aids.map((a, i) => <span key={a.id}>{i ? ', ' : ' '}<Link href={`/labs/${a.id}/`} style={{ color: 'var(--accent)' }}><T v={a.title} /></Link></span>)}</>}</span>
                        </span>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <details key={g.label.en} style={{ marginTop: 12 }}>
                  <summary className="eyebrow" style={{ cursor: 'pointer' }}><T v={g.label} /> ({fs.length})</summary>
                  <div className="row" style={{ gap: 6, flexWrap: 'wrap', marginTop: 8 }}>{fs.map((f) => <Link key={f.id} className="chip" href={`/course/${c.id}/${f.id}/`}>{ICON[f.kind]} {f.rel}</Link>)}</div>
                </details>
              );
            })}
          </div>
        ))}
        <p className="tiny muted">Built {idx.built.slice(0, 10)} · © Databricks, Inc. course material, shown privately for the account owner's own study.</p>
      </div>}
    </>
  );
}
