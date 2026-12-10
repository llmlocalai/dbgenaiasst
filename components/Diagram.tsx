'use client';
// Architecture / process-map renderer. Nodes are boxes on a 1000x600 canvas; edges show the flow.
// Optional: caption (one-line takeaway), node notes (shown on click), and steps (guided step-through).
import { useState } from 'react';
import Link from 'next/link';
import type { Diagram as D } from '@/lib/types';
import { pick, useLang, T } from '@/lib/i18n';

const W = 176;
const KIND: Record<string, string> = { user: '#38bdf8', data: '#fbbf24', external: '#94a3b8', decision: '#f472b6', service: '#ff9a3c' };

// Split an over-long identifier at _ . ( / : boundaries (or hard) so it fits a line.
function chunk(t: string, cap: number): string[] {
  const out: string[] = [];
  while (t.length > cap) {
    let cut = -1;
    for (let i = cap; i > cap / 2; i--) if ('_.(/:,-'.includes(t[i - 1])) { cut = i; break; }
    if (cut < 0) cut = cap;
    out.push(t.slice(0, cut)); t = t.slice(cut);
  }
  out.push(t);
  return out;
}

function wrap(s: string, max: number, maxLines = 5) {
  const isCjk = /[一-鿿　-〿＀-￯]/.test(s);
  const lines: string[] = [];
  if (isCjk) {
    // CJK: a Chinese character is about twice as wide as a Latin letter at this size.
    const cap = Math.floor(max * 0.5);
    const width = (t: string) => (/[一-鿿　-〿＀-￯]/.test(t) ? t.length : t.length * 0.62 + (t.match(/[A-Z]/g)?.length ?? 0) * 0.1);
    const raw = s.match(/[A-Za-z0-9_.()/:@\-]+|\s+|./g) ?? [];
    const toks = raw.flatMap((t) => (width(t) > cap ? chunk(t, Math.floor(cap / 0.6)) : [t]));
    let cur = ''; let w = 0;
    for (const t of toks) {
      const tw = width(t);
      if (w + tw > cap && cur.trim()) { lines.push(cur.trim()); cur = ''; w = 0; }
      if (!cur && !t.trim()) continue;
      cur += t; w += tw;
    }
    if (cur.trim()) lines.push(cur.trim());
  } else {
    const cap = max - 2;
    let cur = '';
    for (const word of s.split(/\s+/).filter(Boolean).flatMap((x) => (x.length > cap ? chunk(x, cap) : [x]))) {
      if ((cur + ' ' + word).trim().length > cap) { if (cur) lines.push(cur); cur = word; } else cur = (cur + ' ' + word).trim();
    }
    if (cur) lines.push(cur);
  }
  if (lines.length > maxLines) { const k = lines.slice(0, maxLines); k[maxLines - 1] = k[maxLines - 1].replace(/.?$/, '…'); return k; }
  return lines;
}

export default function Diagram({ d, names }: { d: D; names: Record<string, string> }) {
  const lang = useLang(); const L = lang === 'zh' ? 'zh' : 'en';
  const [on, setOn] = useState<string | null>(null);
  const [step, setStep] = useState<number | null>(null);
  if (!d?.nodes?.length) return null;
  const pos = Object.fromEntries(d.nodes.map((n) => [n.id, n]));
  const lab = Object.fromEntries(d.nodes.map((n) => [n.id, wrap(pick(n.label, L), 22)]));
  const hOf = (id: string) => Math.max(58, 22 + lab[id].length * 15);
  const sel = on ? pos[on] : null;
  const steps = d.steps ?? [];
  const lit = step !== null && steps[step] ? new Set(steps[step].nodes) : null;
  const seen = step !== null ? new Set(steps.slice(0, step + 1).flatMap((s) => s.nodes)) : null;
  const G = d.groups ?? [];
  const xs = d.nodes.map((n) => n.x); const ys = d.nodes.map((n) => n.y);
  // Fit the viewBox to every box and group (canvas coordinates may exceed 1000 after layout spreading).
  const hs = d.nodes.map((n) => hOf(n.id));
  const minX = Math.min(...xs.map((x) => x - W / 2 - 12), ...G.map((g) => g.x - 8)); const maxX = Math.max(...xs.map((x) => x + W / 2 + 12), ...G.map((g) => g.x + g.w + 8));
  const minY = Math.min(...ys.map((y, i) => y - hs[i] / 2 - 14), ...G.map((g) => g.y - 26)); const maxY = Math.max(...ys.map((y, i) => y + hs[i] / 2 + 14), ...G.map((g) => g.y + g.h + 8));
  const active = (id: string) => (lit ? lit.has(id) : on ? on === id : true);
  return (
    <div className="col">
      {d.caption && <p className="small" style={{ margin: 0 }}>💡 <T v={d.caption} /></p>}
      <div className="dg-scroll" style={{ ['--dg-min' as string]: `${Math.round((maxX - minX) * 0.6)}px` }}>
      <svg className="diagram" viewBox={`${minX} ${minY} ${maxX - minX} ${maxY - minY}`} role="img" aria-label={pick(d.title, L)}>
        <defs><marker id="arr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="var(--text-3)" /></marker></defs>
        {G.map((g, i) => (
          <g key={`g${i}`}>
            <rect x={g.x} y={g.y} width={g.w} height={g.h} rx={14} fill={g.tone === 'blue' ? 'rgba(56,189,248,.07)' : 'rgba(255,255,255,.025)'} stroke={g.tone === 'blue' ? '#38bdf8' : 'var(--line, #475569)'} strokeDasharray={g.dashed ? '7 6' : undefined} />
            <text x={g.x + 10} y={g.y - 8} className="dg-glabel" fill={g.tone === 'brand' ? 'var(--brand)' : 'var(--text-2, #cbd5e1)'} style={{ fontWeight: 700, fontSize: 13 }}>{pick(g.label, L)}</text>
          </g>
        ))}
        {d.edges.map((e, i) => {
          const a = pos[e.from]; const b = pos[e.to]; if (!a || !b) return null;
          const dx = b.x - a.x; const dy = b.y - a.y;
          const t = (n: { id: string; x: number; y: number }, sx: number, sy: number) => { const k = Math.min(Math.abs((W / 2) / (sx || 1e-6)), Math.abs((hOf(n.id) / 2) / (sy || 1e-6))); return { x: n.x + sx * k, y: n.y + sy * k }; };
          const len = Math.hypot(dx, dy) || 1; const q1 = t(a, dx / len, dy / len); const q2 = t(b, -dx / len, -dy / len);
          // Offset a pair of opposite edges so both stay visible.
          const twin = d.edges.some((o) => o.from === e.to && o.to === e.from); const off = twin ? 9 : 0; const nx = (-dy / len) * off; const ny = (dx / len) * off;
          const p1 = { x: q1.x + nx, y: q1.y + ny }; const p2 = { x: q2.x + nx, y: q2.y + ny };
          const hl = lit ? lit.has(e.from) && lit.has(e.to) : on ? e.from === on || e.to === on : false;
          const dim = lit ? !(seen?.has(e.from) && seen?.has(e.to)) : on ? !hl : false;
          return (
            <g key={i} opacity={dim ? 0.2 : 1}>
              <path className="dg-edge" d={`M${p1.x},${p1.y} L${p2.x},${p2.y}`} markerEnd="url(#arr)" style={{ ...(hl ? { stroke: 'var(--brand)', strokeWidth: 2.5 } : {}), ...(e.dashed ? { strokeDasharray: '6 5' } : {}) }} />
              {e.label && <text className="dg-elabel" x={(p1.x + p2.x) / 2 + nx * 1.6} y={(p1.y + p2.y) / 2 - 6 + ny * 1.6} textAnchor="middle">{pick(e.label, L).slice(0, 40)}</text>}
            </g>
          );
        })}
        {d.nodes.map((n) => {
          const lines = lab[n.id]; const H = hOf(n.id);
          const c = KIND[n.kind || (n.service ? 'service' : 'external')] || KIND.service;
          const dim = lit ? !seen?.has(n.id) : false;
          return (
            <g key={n.id} className={`dg-node ${on === n.id || (lit && lit.has(n.id)) ? 'on' : ''}`} opacity={dim ? 0.3 : active(n.id) || !on ? 1 : 0.55} transform={`translate(${n.x - W / 2},${n.y - H / 2})`} onClick={() => setOn(on === n.id ? null : n.id)} style={{ cursor: 'pointer' }} tabIndex={0} onKeyDown={(e) => { if (e.key === 'Enter') setOn(n.id); }}>
              <rect width={W} height={H} rx={12} />
              <rect width={5} height={H - 16} x={0} y={8} rx={2} fill={c} stroke="none" />
              {n.note && <circle cx={W - 10} cy={10} r={4} fill="var(--accent)" />}
              {lines.map((l, i) => <text key={i} x={W / 2 + 2} y={H / 2 + (i - (lines.length - 1) / 2) * 15 + 4} textAnchor="middle">{l}</text>)}
            </g>
          );
        })}
      </svg>
      </div>
      {steps.length > 0 && (
        <div className="card" style={{ background: 'var(--bg-2, rgba(255,255,255,.03))' }}>
          <div className="row between">
            <b>▶ <T v={{ en: 'Step through this map', zh: '逐步讲解此图' }} /></b>
            <div className="row" style={{ gap: 6 }}>
              <button className="btn sm" disabled={step === null || step === 0} onClick={() => setStep((s) => (s === null ? 0 : Math.max(0, s - 1)))}>←</button>
              <span className="tiny muted">{step === null ? `0/${steps.length}` : `${step + 1}/${steps.length}`}</span>
              <button className="btn sm primary" disabled={step !== null && step >= steps.length - 1} onClick={() => { setOn(null); setStep((s) => (s === null ? 0 : Math.min(steps.length - 1, s + 1))); }}>{step === null ? <T v={{ en: 'Start', zh: '开始' }} /> : '→'}</button>
              {step !== null && <button className="btn sm" onClick={() => setStep(null)}><T v={{ en: 'Show all', zh: '显示全部' }} /></button>}
            </div>
          </div>
          {step !== null && steps[step] && <p className="small rise" style={{ margin: '8px 0 0' }}><b>{step + 1}.</b> <T v={steps[step].text} /></p>}
        </div>
      )}
      <div className="row tiny muted">
        {Object.entries({ service: { en: 'Databricks feature', zh: 'Databricks 功能' }, data: { en: 'Data', zh: '数据' }, user: { en: 'User / client', zh: '用户 / 客户端' }, decision: { en: 'Decision', zh: '决策' }, external: { en: 'External', zh: '外部系统' } }).map(([k, v]) => (
          <span key={k} className="row" style={{ gap: 5 }}><i style={{ width: 10, height: 10, borderRadius: 3, background: KIND[k], display: 'inline-block' }} /><T v={v} /></span>
        ))}
        <span>· <T v={{ en: 'Click a box for details and connections', zh: '点击方框查看详情和连接关系' }} /></span>
        {d.source && <span>· 🎓 {d.source}</span>}
      </div>
      {sel && (
        <div className="card rise">
          <b><T v={sel.label} /></b>
          {sel.note && <p className="small" style={{ margin: '6px 0 0' }}><T v={sel.note} /></p>}
          {sel.service && <div className="small muted" style={{ marginTop: 4 }}>{names[sel.service] || sel.service} · <Link href={`/services/${sel.service}/`} style={{ color: 'var(--accent)' }}><T v={{ en: 'Open in service encyclopedia →', zh: '在服务百科中打开 →' }} /></Link></div>}
          <ul className="small" style={{ margin: '8px 0 0', paddingLeft: 18 }}>
            {d.edges.filter((e) => e.from === sel.id || e.to === sel.id).map((e, i) => (
              <li key={i}>{e.from === sel.id ? '→' : '←'} <T v={pos[e.from === sel.id ? e.to : e.from]?.label} />{e.label ? <span className="muted"> · <T v={e.label} /></span> : null}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
