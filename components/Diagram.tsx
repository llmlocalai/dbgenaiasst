'use client';
// Architecture diagram renderer. Nodes are boxes on a 1000x600 canvas; edges animate the data flow.
import { useState } from 'react';
import Link from 'next/link';
import type { Diagram as D } from '@/lib/types';
import { pick, useLang, T } from '@/lib/i18n';

const W = 168; const H = 58;
const KIND: Record<string, string> = { user: '#38bdf8', data: '#fbbf24', external: '#94a3b8', decision: '#f472b6', service: '#ff9a3c' };

function wrap(s: string, max: number) {
  const words = s.split(/(\s+)/).filter((x) => x.trim()); const lines: string[] = []; let cur = '';
  const isCjk = /[一-鿿]/.test(s);
  if (isCjk) { for (let i = 0; i < s.length; i += Math.floor(max * 0.6)) lines.push(s.slice(i, i + Math.floor(max * 0.6))); return lines.slice(0, 3); }
  for (const w of words) { if ((cur + ' ' + w).trim().length > max) { if (cur) lines.push(cur); cur = w; } else cur = (cur + ' ' + w).trim(); }
  if (cur) lines.push(cur);
  return lines.slice(0, 3);
}

export default function Diagram({ d, names }: { d: D; names: Record<string, string> }) {
  const lang = useLang(); const L = lang === 'zh' ? 'zh' : 'en';
  const [on, setOn] = useState<string | null>(null);
  if (!d?.nodes?.length) return null;
  const pos = Object.fromEntries(d.nodes.map((n) => [n.id, n]));
  const sel = on ? pos[on] : null;
  const xs = d.nodes.map((n) => n.x); const ys = d.nodes.map((n) => n.y);
  const minX = Math.max(0, Math.min(...xs) - W / 2 - 20); const maxX = Math.min(1000, Math.max(...xs) + W / 2 + 20);
  const minY = Math.max(0, Math.min(...ys) - H / 2 - 30); const maxY = Math.min(600, Math.max(...ys) + H / 2 + 30);
  return (
    <div className="col">
      <svg className="diagram" viewBox={`${minX} ${minY} ${maxX - minX} ${maxY - minY}`} role="img" aria-label={pick(d.title, L)}>
        <defs><marker id="arr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="var(--text-3)" /></marker></defs>
        {d.edges.map((e, i) => {
          const a = pos[e.from]; const b = pos[e.to]; if (!a || !b) return null;
          const dx = b.x - a.x; const dy = b.y - a.y;
          // Trim the line to the box borders.
          const t = (n: { x: number; y: number }, sx: number, sy: number) => { const k = Math.min(Math.abs((W / 2) / (sx || 1e-6)), Math.abs((H / 2) / (sy || 1e-6))); return { x: n.x + sx * k, y: n.y + sy * k }; };
          const len = Math.hypot(dx, dy) || 1; const p1 = t(a, dx / len, dy / len); const p2 = t(b, -dx / len, -dy / len);
          const hl = on && (e.from === on || e.to === on);
          return (
            <g key={i} opacity={on && !hl ? 0.25 : 1}>
              <path className="dg-edge" d={`M${p1.x},${p1.y} L${p2.x},${p2.y}`} markerEnd="url(#arr)" style={hl ? { stroke: 'var(--brand)' } : undefined} />
              {e.label && <text className="dg-elabel" x={(p1.x + p2.x) / 2} y={(p1.y + p2.y) / 2 - 6} textAnchor="middle">{pick(e.label, L).slice(0, 34)}</text>}
            </g>
          );
        })}
        {d.nodes.map((n) => {
          const lines = wrap(pick(n.label, L), 20);
          const c = KIND[n.kind || (n.service ? 'service' : 'external')] || KIND.service;
          return (
            <g key={n.id} className={`dg-node ${on === n.id ? 'on' : ''}`} transform={`translate(${n.x - W / 2},${n.y - H / 2})`} onClick={() => setOn(on === n.id ? null : n.id)} style={{ cursor: 'pointer' }} tabIndex={0} onKeyDown={(e) => { if (e.key === 'Enter') setOn(n.id); }}>
              <rect width={W} height={H} rx={12} />
              <rect width={5} height={H - 16} x={0} y={8} rx={2} fill={c} stroke="none" />
              {lines.map((l, i) => <text key={i} x={W / 2 + 2} y={H / 2 + (i - (lines.length - 1) / 2) * 15 + 4} textAnchor="middle">{l}</text>)}
            </g>
          );
        })}
      </svg>
      <div className="row tiny muted">
        {Object.entries({ service: { en: 'Databricks feature', zh: 'Databricks 功能' }, data: { en: 'Data', zh: '数据' }, user: { en: 'User / client', zh: '用户 / 客户端' }, decision: { en: 'Decision', zh: '决策' }, external: { en: 'External', zh: '外部系统' } }).map(([k, v]) => (
          <span key={k} className="row" style={{ gap: 5 }}><i style={{ width: 10, height: 10, borderRadius: 3, background: KIND[k], display: 'inline-block' }} /><T v={v} /></span>
        ))}
        <span>· <T v={{ en: 'Click a box to trace its connections', zh: '点击方框查看其连接关系' }} /></span>
      </div>
      {sel && (
        <div className="card rise">
          <b><T v={sel.label} /></b>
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
