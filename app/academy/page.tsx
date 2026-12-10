// Course ↔ app map: every lesson of the four Academy courses, with links into the Academy and back to our sections.
import Link from 'next/link';
import { PageHead } from '@/components/PageHead';
import { T } from '@/lib/i18n';
import { lessons } from '@/lib/content';
import { ACADEMY_COURSE_ORDER, academyCourses, academyLessons, coverageOf } from '@/lib/academy';

export const metadata = { title: 'Academy courses ↔ lessons' };

const KIND = { lecture: { en: 'Lecture', zh: '讲座' }, demo: { en: 'Demo', zh: '演示' }, summary: { en: 'Summary', zh: '总结' }, quiz: { en: 'Quiz', zh: '测验' } } as const;

export default function Page() {
  const courses = academyCourses(); const all = academyLessons();
  const ours = new Map(lessons().map((l) => [l.id, l]));
  return (
    <>
      <PageHead eyebrow={{ en: 'Cross-learning', zh: '交叉学习' }} title={{ en: 'Academy courses ↔ this app', zh: 'Academy 课程 ↔ 本应用' }}
        sub={{ en: 'Every lesson of the four Databricks Academy courses, linked to the exact Academy page and to the sections and demo walkthroughs here that teach it. Academy links need your Academy sign-in and open in a new tab.', zh: '四门 Databricks Academy 课程的每一节，都链接到 Academy 原页面，以及本应用中讲解它的章节和演示讲解。Academy 链接需登录 Academy，会在新标签页打开。' }} />
      <div className="stack">
        {ACADEMY_COURSE_ORDER.map((cid) => {
          const c = courses[cid]; const items = Object.entries(all).filter(([, l]) => l.course === cid);
          return (
            <section key={cid} className="card" id={`course-${cid}`}>
              <h2 style={{ marginTop: 0 }}>🎓 {cid} · <a href={c.url} target="_blank" rel="noopener noreferrer"><T v={c.title} /> ↗</a></h2>
              <ol className="col" style={{ gap: 12, paddingLeft: 18 }}>
                {items.map(([key, l]) => {
                  const cov = coverageOf(key);
                  return (
                    <li key={key} id={key.replace(':', '-')}>
                      <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
                        <span className="chip"><T v={KIND[l.kind]} /></span>
                        <a href={l.url} target="_blank" rel="noopener noreferrer"><b><T v={l.title} /></b> ↗</a>
                      </div>
                      {cov.length > 0 ? (
                        <div className="row tiny" style={{ gap: 6, flexWrap: 'wrap', marginTop: 6 }}>
                          <span className="muted"><T v={{ en: 'Taught here:', zh: '本应用对应：' }} /></span>
                          {cov.map((x, i) => {
                            const L = ours.get(x.lessonId); if (!L) return null;
                            if (x.walkthrough !== undefined) {
                              const w = L.walkthroughs?.[x.walkthrough];
                              return <Link key={i} className="chip" href={`/learn/${x.lessonId}/?tab=demos`}>🖥️ {x.lessonId} · {w ? <T v={w.title} /> : <T v={{ en: 'Demo walkthrough', zh: '演示讲解' }} />}</Link>;
                            }
                            const sIdx = L.sections.findIndex((s) => s.id === x.sectionId); const s = L.sections[sIdx];
                            return <Link key={i} className={`chip ${x.rel === 'related' ? '' : 'ok'}`} href={`/learn/${x.lessonId}/?tab=learn#${x.sectionId}`}>📘 {x.lessonId} §{sIdx + 1} · {s ? <T v={s.heading} /> : x.sectionId}</Link>;
                          })}
                        </div>
                      ) : <div className="tiny muted" style={{ marginTop: 6 }}><T v={{ en: 'Course wrap-up or quiz: review it in the Academy.', zh: '课程总结或测验：请在 Academy 中复习。' }} /></div>}
                    </li>
                  );
                })}
              </ol>
            </section>
          );
        })}
      </div>
    </>
  );
}
