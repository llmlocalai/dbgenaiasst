'use client';
// Interactive radial knowledge map: exam → domains → tasks → skills, with services orbiting their tasks.
// Pan by dragging, zoom with the wheel or buttons, click any node for details and links.
import Link from 'next/link';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { Bi, Domain } from '@/lib/types';
import { useGame } from '@/lib/store';
import { useHydrated } from '@/lib/useHydrated';
import { T, pick, useLang } from '@/lib/i18n';
import { WORLDS } from '@/lib/worlds';
import { skillMastery, masteryBy, type QMeta } from '@/lib/analytics';

interface N { id: string; kind: 'root' | 'domain' | 'task' | 'skill' | 'service'; label: Bi; x: number; y: number; r: number; color: string; parent?: string; d?: string }
const C = 600;

export default function MapClient({ domains, taskServices, names, index }: { domains: Domain[]; taskServices: Record<string, string[]>; names: Record<string, string>; index: QMeta[] }) {
  const lang = useLang(); const L = lang === 'zh' ? 'zh' : 'en';
  const h = useHydrated(); const items = useGame((s) => s.items);
  const sk = skillMastery(index, h ? items : {}); const tk = masteryBy(index, h ? items : {}, 'task');
  const [sel, setSel] = useState<string | null>(null);
  const [showSvc, setShowSvc] = useState(false);
  const [q, setQ] = useState('');
  const [view, setView] = useState({ x: 0, y: 0, w: 1200, h: 1200 });
  const drag = useRef<{ x: number; y: number; vx: number; vy: number } | null>(null);
  const svgRef = useRef<SVGSVGElement>(null);

  const nodes = useMemo(() => {
    const out: N[] = [{ id: 'root', kind: 'root', label: { en: 'GenAI Eng', zh: 'GenAI 工程师' }, x: C, y: C, r: 46, color: 'var(--accent)' }];
    const tasks = domains.flatMap((d) => d.tasks.map((t) => ({ d, t })));
    const skills = tasks.flatMap(({ d, t }) => t.skills.map((s) => ({ d, t, s })));
    // Angles: skills are evenly spread; tasks and domains sit at the middle of their children.
    const ang: Record<string, number> = {};
    skills.forEach((x, i) => { ang[x.s.id] = (i / skills.length) * Math.PI * 2 - Math.PI / 2; });
    for (const { t } of tasks) { const a = t.skills.map((s) => ang[s.id]); ang[t.id] = (a[0] + a[a.length - 1]) / 2; }
    for (const d of domains) { const a = d.tasks.map((t) => ang[t.id]); ang[d.id] = (a[0] + a[a.length - 1]) / 2; }
    const at = (a: number, r: number) => ({ x: C + Math.cos(a) * r, y: C + Math.sin(a) * r });
    for (const d of domains) {
      const w = WORLDS[d.id];
      out.push({ id: d.id, kind: 'domain', label: { en: w.name.en, zh: w.name.zh }, ...at(ang[d.id], 175), r: 30, color: w.color, parent: 'root', d: d.id });
      for (const t of d.tasks) {
        out.push({ id: t.id, kind: 'task', label: t.title, ...at(ang[t.id], 330), r: 17, color: w.color, parent: d.id, d: d.id });
        for (const s of t.skills) out.push({ id: s.id, kind: 'skill', label: s.text, ...at(ang[s.id], 480), r: 6.5, color: w.color, parent: t.id, d: d.id });
      }
    }
    if (showSvc) {
      const seen = new Map<string, string[]>();
      for (const [t, svcs] of Object.entries(taskServices)) for (const s of svcs) seen.set(s, [...(seen.get(s) ?? []), t]);
      const list = [...seen.entries()].sort((a, b) => ang[a[1][0]] - ang[b[1][0]]);
      list.forEach(([s, ts], i) => {
        const a = (i / list.length) * Math.PI * 2 - Math.PI / 2;
        out.push({ id: `svc:${s}`, kind: 'service', label: { en: names[s] || s, zh: names[s] || s }, ...at(a, 575), r: 5, color: 'var(--text-3)', parent: ts.join(',') });
      });
    }
    return out;
  }, [domains, taskServices, names, showSvc]);
  const byId = useMemo(() => Object.fromEntries(nodes.map((n) => [n.id, n])), [nodes]);

  useEffect(() => {
    const f = new URL(location.href).searchParams.get('focus');
    if (f && byId[f]) { setSel(f); const n = byId[f]; setView({ x: n.x - 400, y: n.y - 400, w: 800, h: 800 }); }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const zoom = (k: number, cx = view.x + view.w / 2, cy = view.y + view.h / 2) => {
    const w = Math.max(250, Math.min(1600, view.w * k));
    setView({ x: cx - ((cx - view.x) * w) / view.w, y: cy - ((cy - view.y) * w) / view.h, w, h: w });
  };
  const onWheel = (e: React.WheelEvent) => {
    const svg = svgRef.current; if (!svg) return;
    const r = svg.getBoundingClientRect(); const cx = view.x + ((e.clientX - r.left) / r.width) * view.w; const cy = view.y + ((e.clientY - r.top) / r.height) * view.h;
    zoom(e.deltaY > 0 ? 1.12 : 0.89, cx, cy);
  };
  const hit = q.trim().toLowerCase();
  const matches = hit ? new Set(nodes.filter((n) => n.id.includes(hit) || pick(n.label, 'en').toLowerCase().includes(hit) || n.label.zh.includes(q.trim())).map((n) => n.id)) : null;
  const chain = new Set<string>();
  if (sel) { let c: N | undefined = byId[sel]; while (c) { chain.add(c.id); c = c.parent && !c.parent.includes(',') ? byId[c.parent] : undefined; } nodes.forEach((n) => { if (n.parent === sel || n.parent?.split(',').includes(sel)) chain.add(n.id); }); }
  const s = sel ? byId[sel] : null;
  const skillsOfSel = s?.kind === 'task' ? domains.flatMap((d) => d.tasks).find((t) => t.id === s.id)?.skills ?? [] : [];

  return (
    <div className="grid" style={{ gridTemplateColumns: 'minmax(0,1fr)', gap: 14 }}>
      <div className="row">
        <input type="search" placeholder={lang === 'zh' ? '搜索任务、技能或服务…' : 'Search tasks, skills, services…'} value={q} onChange={(e) => setQ(e.target.value)} style={{ flex: '1 1 260px' }} />
        <button className={`chip ${showSvc ? 'on' : ''}`} onClick={() => setShowSvc(!showSvc)}>☁️ <T v={{ en: 'Show services', zh: '显示服务' }} /></button>
        <button className="btn sm" onClick={() => zoom(0.8)} aria-label="Zoom in">＋</button>
        <button className="btn sm" onClick={() => zoom(1.25)} aria-label="Zoom out">－</button>
        <button className="btn sm ghost" onClick={() => { setView({ x: 0, y: 0, w: 1200, h: 1200 }); setSel(null); }}>↺</button>
      </div>
      <div className="mapwrap">
        <svg ref={svgRef} viewBox={`${view.x} ${view.y} ${view.w} ${view.h}`} onWheel={onWheel}
          onPointerDown={(e) => { drag.current = { x: e.clientX, y: e.clientY, vx: view.x, vy: view.y }; (e.target as Element).setPointerCapture?.(e.pointerId); }}
          onPointerMove={(e) => { const d = drag.current; const svg = svgRef.current; if (!d || !svg) return; const k = view.w / svg.getBoundingClientRect().width; setView({ ...view, x: d.vx - (e.clientX - d.x) * k, y: d.vy - (e.clientY - d.y) * k }); }}
          onPointerUp={() => { drag.current = null; }} role="img" aria-label="Knowledge map">
          {[175, 330, 480].map((r) => <circle key={r} cx={C} cy={C} r={r} fill="none" stroke="var(--border)" strokeDasharray="3 6" />)}
          {nodes.filter((n) => n.parent).flatMap((n) => n.parent!.split(',').map((p) => {
            const a = byId[p]; if (!a) return null; const on = chain.has(n.id) && chain.has(p);
            return <path key={`${n.id}-${p}`} className="map-link" d={`M${a.x},${a.y} Q${(a.x + n.x) / 2 + (C - (a.x + n.x) / 2) * 0.15},${(a.y + n.y) / 2 + (C - (a.y + n.y) / 2) * 0.15} ${n.x},${n.y}`} strokeWidth={on ? 2 : 0.8} stroke={on ? n.color : undefined} opacity={sel && !on ? 0.15 : n.kind === 'service' ? 0.35 : 0.7} />;
          }))}
          {nodes.map((n) => {
            const dim = (sel && !chain.has(n.id)) || (matches && !matches.has(n.id));
            const m = n.kind === 'skill' ? sk[n.id] : n.kind === 'task' ? tk[n.id] : undefined;
            const fill = n.kind === 'root' ? 'var(--accent)' : m?.n ? (m.raw >= 0.75 ? 'var(--ok)' : m.raw >= 0.5 ? 'var(--warn)' : 'var(--bad)') : `color-mix(in srgb, ${n.color} 30%, var(--surface-solid))`;
            const label = n.kind === 'skill' || n.kind === 'service' ? (n.kind === 'service' ? pick(n.label, L) : n.id) : n.kind === 'task' ? n.id : pick(n.label, L);
            const a = Math.atan2(n.y - C, n.x - C); const outer = n.kind === 'skill' || n.kind === 'service';
            return (
              <g key={n.id} className="map-node" opacity={dim ? 0.18 : 1} onClick={(e) => { e.stopPropagation(); setSel(sel === n.id ? null : n.id); }}>
                <circle cx={n.x} cy={n.y} r={sel === n.id ? n.r + 4 : n.r} fill={fill} stroke={n.color} strokeWidth={sel === n.id ? 3 : 1.5} />
                {outer ? (
                  <text x={n.x + Math.cos(a) * (n.r + 6)} y={n.y + Math.sin(a) * (n.r + 6)} fontSize={n.kind === 'service' ? 9 : 10} textAnchor={Math.cos(a) >= 0 ? 'start' : 'end'} dominantBaseline="middle" transform={`rotate(${(a * 180) / Math.PI + (Math.cos(a) < 0 ? 180 : 0)} ${n.x + Math.cos(a) * (n.r + 6)} ${n.y + Math.sin(a) * (n.r + 6)})`} style={{ fill: 'var(--text-2)' }}>{label}</text>
                ) : (
                  <text x={n.x} y={n.kind === 'root' ? n.y + 5 : n.y + n.r + 14} fontSize={n.kind === 'root' ? 15 : n.kind === 'domain' ? 13 : 11} fontWeight={750} textAnchor="middle" style={n.kind === 'root' ? { fill: '#fff' } : undefined}>{label}</text>
                )}
              </g>
            );
          })}
        </svg>
      </div>
      <div className="row tiny muted"><span>🟢 ≥75%</span><span>🟡 50–75%</span><span>🔴 &lt;50%</span><span>· <T v={{ en: 'colored by your practice accuracy; unattempted nodes use the domain color', zh: '按练习正确率着色；未练习的节点显示领域颜色' }} /></span></div>
      {s && (
        <div className="card rise">
          <div className="eyebrow">{{ root: 'Exam', domain: 'Domain · 领域', task: 'Task · 任务', skill: 'Skill · 技能', service: 'Service · 服务' }[s.kind]} · {s.id.replace('svc:', '')}</div>
          <h3 style={{ marginTop: 6 }}><T v={s.label} /></h3>
          {s.kind === 'domain' && <div className="row"><Link className="btn sm" href={`/world/${s.id}/`}><T v={{ en: 'Open world', zh: '进入世界' }} /></Link><Link className="btn sm" href={`/practice/?domain=${s.id}`}>🎯</Link></div>}
          {s.kind === 'task' && <>
            <ul className="small" style={{ paddingLeft: 18 }}>{skillsOfSel.map((k) => <li key={k.id}><b>{k.id}</b> <span className="muted"><T v={k.text} /></span></li>)}</ul>
            <div className="row" style={{ marginBottom: 8 }}>{(taskServices[s.id] ?? []).map((x) => <Link key={x} className="chip" href={`/services/${x}/`}>{names[x] || x}</Link>)}</div>
            <div className="row"><Link className="btn sm primary" href={`/learn/${s.id}/`}>📘 <T v={{ en: 'Lesson', zh: '课程' }} /></Link><Link className="btn sm" href={`/practice/?task=${s.id}`}>🎯 <T v={{ en: 'Practice', zh: '练习' }} /></Link></div>
          </>}
          {s.kind === 'skill' && <div className="row"><Link className="btn sm" href={`/learn/${s.parent}/`}>📘 <T v={{ en: `Lesson ${s.parent}`, zh: `课程 ${s.parent}` }} /></Link><span className="chip">{sk[s.id]?.n ? `${Math.round(sk[s.id].raw * 100)}% · ${sk[s.id].n}` : '—'}</span></div>}
          {s.kind === 'service' && <div className="row"><Link className="btn sm" href={`/services/${s.id.slice(4)}/`}>☁️ <T v={{ en: 'Encyclopedia', zh: '服务百科' }} /></Link>{s.parent!.split(',').map((t) => <Link key={t} className="chip" href={`/learn/${t}/`}>{t}</Link>)}</div>}
        </div>
      )}
    </div>
  );
}
