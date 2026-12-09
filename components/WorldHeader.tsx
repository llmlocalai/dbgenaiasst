'use client';
import Link from 'next/link';
import type { Domain } from '@/lib/types';
import { useGame } from '@/lib/store';
import { useHydrated } from '@/lib/useHydrated';
import { T } from '@/lib/i18n';
import { WORLDS } from '@/lib/worlds';
import { masteryBy, skillMastery, type QMeta } from '@/lib/analytics';
import { Ring } from './ui';

export default function WorldHeader({ domain, index }: { domain: Domain; index: QMeta[] }) {
  const h = useHydrated();
  const items = useGame((s) => s.items);
  const w = WORLDS[domain.id];
  const m = masteryBy(index, h ? items : {}, 'domain')[domain.id];
  const sk = skillMastery(index, h ? items : {});
  return (
    <section className={`world w-${domain.id}`} style={{ minHeight: 0, marginBottom: 20 }}>
      <div className="w-orb" style={{ width: 340, height: 340, right: -90, bottom: -140 }} />
      <div className="row between" style={{ alignItems: 'flex-start' }}>
        <div style={{ flex: '1 1 460px' }}>
          <div className="row"><div className="w-icon">{w.icon}</div><div><div className="eyebrow">{domain.id} · {domain.weight}% <T v={{ en: 'of scored content', zh: '计分内容占比' }} /></div><h1 style={{ margin: 0 }}><T v={w.name} /></h1></div></div>
          <p className="muted" style={{ marginTop: 12 }}><b><T v={domain.title} /></b> — <T v={w.tagline} /></p>
          <div className="row">
            <Link className="btn primary" href={`/practice/?domain=${domain.id}`}>🎯 <T v={{ en: 'Domain drill', zh: '领域专项练习' }} /></Link>
            <Link className="btn" href={`/exam/?domain=${domain.id}`}>⏱️ <T v={{ en: 'Domain exam', zh: '领域考试' }} /></Link>
            <Link className="btn ghost" href={`/map/?focus=${domain.id}`}>🕸️ <T v={{ en: 'See on map', zh: '在图谱中查看' }} /></Link>
          </div>
        </div>
        <Ring value={m?.coverage ?? 0} size={124} color={w.color}>
          <div style={{ fontWeight: 850, fontSize: '1.4rem' }}>{m?.n ? `${Math.round(m.raw * 100)}%` : '—'}</div>
          <div className="tiny muted"><T v={{ en: `accuracy · ${m?.n ?? 0}/${m?.bank ?? 0} seen`, zh: `正确率 · 已练 ${m?.n ?? 0}/${m?.bank ?? 0}` }} /></div>
        </Ring>
      </div>
      <details style={{ marginTop: 14 }}>
        <summary className="small" style={{ cursor: 'pointer', fontWeight: 650 }}><T v={{ en: 'All official skills in this domain, with your accuracy', zh: '本领域全部官方技能及你的正确率' }} /></summary>
        <div className="col" style={{ marginTop: 10, gap: 6 }}>
          {domain.tasks.flatMap((t) => t.skills).map((k) => {
            const x = sk[k.id];
            return (
              <div key={k.id} className="row small" style={{ alignItems: 'flex-start', flexWrap: 'nowrap' }}>
                <span className="chip" style={{ minWidth: 58 }}>{k.id}</span>
                <span style={{ flex: 1 }} className="muted"><T v={k.text} /></span>
                <span className={`chip ${x?.n ? (x.raw >= .75 ? 'ok' : x.raw < .5 ? 'bad' : 'warn') : ''}`}>{x?.n ? `${Math.round(x.raw * 100)}% · ${x.n}` : '—'}</span>
              </div>
            );
          })}
        </div>
      </details>
    </section>
  );
}
