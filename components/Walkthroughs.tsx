'use client';
// Demo walkthroughs: the Academy demo videos turned into numbered "what you do, what you see, why it matters" steps.
import { useState } from 'react';
import type { Walkthrough } from '@/lib/types';
import { T } from '@/lib/i18n';
import { WalkthroughAcademyLink } from './AcademyLinks';

export default function Walkthroughs({ items, lessonId }: { items: Walkthrough[]; lessonId?: string }) {
  const [open, setOpen] = useState(0);
  return (
    <div className="col" style={{ gap: 14 }}>
      <div className="card small muted"><T v={{ en: 'Each walkthrough retells an Academy demo step by step: what is done, what appears on screen, and why it matters for the exam.', zh: '每个逐步讲解都复述一段 Academy 演示：做了什么、屏幕上出现了什么，以及它对考试的意义。' }} /></div>
      {items.map((w, wi) => (
        <div key={wi} className="card">
          <button className="row between" style={{ width: '100%', background: 'none', border: 0, color: 'inherit', cursor: 'pointer', padding: 0, textAlign: 'left' }} onClick={() => setOpen(open === wi ? -1 : wi)}>
            <h3 style={{ margin: 0 }}>🖥️ <T v={w.title} /></h3>
            <span className="chip">🎓 {w.source} · {w.steps.length} <T v={{ en: 'steps', zh: '步' }} /> {open === wi ? '▲' : '▼'}</span>
          </button>
          {open === wi && <div className="rise">
            <p className="small" style={{ marginTop: 8 }}><b><T v={{ en: 'Goal: ', zh: '目标：' }} /></b><T v={w.goal} /></p>
            {lessonId && <WalkthroughAcademyLink lessonId={lessonId} index={wi} />}
            <ol className="col" style={{ paddingLeft: 0, listStyle: 'none', gap: 10 }}>
              {w.steps.map((st, i) => (
                <li key={i} className="kp" style={{ alignItems: 'flex-start' }}>
                  <span className="n">{i + 1}</span>
                  <div className="col" style={{ gap: 4, minWidth: 0 }}>
                    <b><T v={st.title} /></b>
                    <span className="small">👁️ <T v={st.see} /></span>
                    {st.code && <pre className="code">{st.code}</pre>}
                    {st.why && <span className="small muted">🎯 <T v={st.why} /></span>}
                  </div>
                </li>
              ))}
            </ol>
            {w.takeaways && w.takeaways.length > 0 && <div className="col" style={{ gap: 6, marginTop: 8 }}>
              <b><T v={{ en: 'Takeaways', zh: '要点' }} /></b>
              {w.takeaways.map((t, i) => <div key={i} className="kp"><span className="n">✓</span><span><T v={t} /></span></div>)}
            </div>}
          </div>}
        </div>
      ))}
    </div>
  );
}
