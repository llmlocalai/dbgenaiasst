'use client';
import Link from 'next/link';
import { motion } from 'motion/react';
import type { Outline } from '@/lib/content';
import type { LessonMeta } from '@/lib/types';
import { useGame } from '@/lib/store';
import { useHydrated } from '@/lib/useHydrated';
import { T } from '@/lib/i18n';
import { WORLDS } from '@/lib/worlds';
import { masteryBy, type QMeta } from '@/lib/analytics';
import { Bar } from './ui';

// A task is "mastered" when its lesson is mostly read and practice accuracy is solid on enough items.
export function taskState(sectionsRead: number, sections: number, m?: { n: number; raw: number }) {
  const readPct = sections ? sectionsRead / sections : 0;
  if (readPct >= 0.8 && m && m.n >= 5 && m.raw >= 0.75) return 'mastered';
  if (sectionsRead > 0 || (m && m.n > 0)) return 'started';
  return 'new';
}

export default function RoadmapClient({ outline, lessons, index, only }: { outline: Outline; lessons: LessonMeta[]; index: QMeta[]; only?: string }) {
  const h = useHydrated();
  const s = useGame();
  const by = masteryBy(index, h ? s.items : {}, 'task');
  const domains = only ? outline.filter((d) => d.id === only) : outline;
  return (
    <div className="stack">
      {domains.map((d, di) => {
        const w = WORLDS[d.id];
        return (
          <section key={d.id} className={`w-${d.id}`} style={{ ['--c' as string]: w.color }}>
            {!only && (
              <div className="row" style={{ margin: '26px 0 12px' }}>
                <span style={{ fontSize: '1.7rem' }}>{w.icon}</span>
                <div><div className="eyebrow">{d.id} · {d.weight}% <T v={{ en: 'of scored content', zh: '计分内容占比' }} /></div><h2 style={{ margin: 0 }}><T v={w.name} /> <span className="muted small" style={{ fontWeight: 500 }}>· <T v={d.title} /></span></h2></div>
              </div>
            )}
            <div className="path">
              {d.tasks.map((t, i) => {
                const meta = lessons.find((l) => l.id === t.id);
                const read = h ? s.lessons[t.id]?.read.length ?? 0 : 0;
                const m = by[t.id];
                const st = taskState(read, meta?.sections ?? 0, m);
                return (
                  <motion.div key={t.id} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.03 * (i + di * 3) }}>
                    {i > 0 && <div className="path-line" />}
                    <Link href={`/learn/${t.id}/`} className="path-node" style={{ marginLeft: `${(i % 2) * 28}px` }}>
                      <div className={`node-orb ${st === 'mastered' ? 'done' : ''}`}>{st === 'mastered' ? '★' : t.id}</div>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div className="row between">
                          <b><T v={t.title} /></b>
                          <span className={`chip ${st === 'mastered' ? 'ok' : st === 'started' ? 'warn' : ''}`}><T v={st === 'mastered' ? { en: 'Mastered', zh: '已掌握' } : st === 'started' ? { en: 'In progress', zh: '进行中' } : { en: 'Not started', zh: '未开始' }} /></span>
                        </div>
                        <div className="row tiny muted" style={{ gap: 14, marginTop: 4 }}>
                          <span>{t.skills} <T v={{ en: 'skills', zh: '项技能' }} /></span>
                          {meta && <span>📖 {read}/{meta.sections}</span>}
                          <span>🎯 {m?.n ?? 0}/{m?.bank ?? 0}{m?.n ? ` · ${Math.round(m.raw * 100)}%` : ''}</span>
                          {!meta && <span className="chip warn"><T v={{ en: 'Lesson being written', zh: '课程编写中' }} /></span>}
                        </div>
                        <div style={{ marginTop: 8 }}><Bar value={meta?.sections ? read / meta.sections : 0} color={w.color} /></div>
                      </div>
                    </Link>
                  </motion.div>
                );
              })}
            </div>
          </section>
        );
      })}
    </div>
  );
}
