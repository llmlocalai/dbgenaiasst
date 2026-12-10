'use client';
// Shared presentational pieces: rich text, bilingual blocks, rings, bars.
import { Fragment, type ReactNode } from 'react';
import type { Bi } from '@/lib/types';
import { useLang } from '@/lib/i18n';

// Inline: **bold** and `code`.
function inline(s: string, key: string): ReactNode[] {
  const out: ReactNode[] = [];
  const re = /(\*\*(?:[^*`]|`[^`]*`)+\*\*|`[^`]+`|(?<![*\w])\*[^*\s][^*]*\*(?![*\w]))/g;
  let last = 0; let m: RegExpExecArray | null; let i = 0;
  while ((m = re.exec(s))) {
    if (m.index > last) out.push(s.slice(last, m.index));
    const tok = m[0]; const k = `${key}-${i++}`; // one key per token (JSX evaluates key after children)
    out.push(tok.startsWith('**') ? <strong key={k}>{inline(tok.slice(2, -2), `${k}b`)}</strong> : tok.startsWith('*') ? <em key={k}>{tok.slice(1, -1)}</em> : <code key={k}>{tok.slice(1, -1)}</code>);
    last = m.index + tok.length;
  }
  if (last < s.length) out.push(s.slice(last));
  return out;
}

// Block: paragraphs separated by blank lines; "- " bullet lines become lists.
export function Rich({ text, lang }: { text: string; lang?: string }) {
  // Fenced ``` code blocks are pulled out first so their lines stay together.
  const src = (text || '').replace(/\r/g, '');
  const segs: { code?: string; text?: string }[] = [];
  const fence = /```[\w-]*\n?([\s\S]*?)```/g; let lastF = 0; let fm: RegExpExecArray | null;
  while ((fm = fence.exec(src))) { if (fm.index > lastF) segs.push({ text: src.slice(lastF, fm.index) }); segs.push({ code: fm[1].replace(/\n$/, '') }); lastF = fm.index + fm[0].length; }
  if (lastF < src.length) segs.push({ text: src.slice(lastF) });
  if (segs.length > 1 || segs[0]?.code !== undefined) {
    return (
      <div className="prose" lang={lang}>
        {segs.map((sg, i) => sg.code !== undefined
          ? <pre key={i} className="code"><code>{sg.code}</code></pre>
          : (sg.text || '').trim() ? <Rich key={i} text={sg.text || ''} /> : null)}
      </div>
    );
  }
  // Numbered items separated by blank lines still form one list.
  const isNum = (b: string) => { const ls = b.split('\n').filter((l) => l.trim()); return ls.length > 0 && ls.every((l) => /^\s*\d+[.)]\s+/.test(l)); };
  const blocks: string[] = [];
  for (const b of src.split(/\n\s*\n/)) { if (blocks.length && isNum(b) && /^\s*\d+[.)]\s+/.test(blocks[blocks.length - 1].trim().split('\n').pop() || '')) blocks[blocks.length - 1] += '\n' + b; else blocks.push(b); }
  return (
    <div className="prose" lang={lang}>
      {blocks.map((b, bi) => {
        const lines = b.split('\n').filter((l) => l.trim());
        const isRow = (l: string) => /^\s*\|.*\|\s*$/.test(l);
        const cells = (l: string) => l.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map((c) => c.trim());
        const tStart = lines.findIndex((l, i) => isRow(l) && i + 1 < lines.length && /^\s*\|[\s:|-]+\|\s*$/.test(lines[i + 1]));
        if (tStart >= 0) {
          let tEnd = tStart + 2; while (tEnd < lines.length && isRow(lines[tEnd])) tEnd++;
          const head = cells(lines[tStart]); const rows = lines.slice(tStart + 2, tEnd).map(cells);
          const before = lines.slice(0, tStart).join('\n'); const after = lines.slice(tEnd).join('\n');
          return (
            <Fragment key={bi}>
              {before.trim() ? <Rich text={before} /> : null}
              <div className="table-wrap"><table className="md-table"><thead><tr>{head.map((h, hi) => <th key={hi}>{inline(h, `${bi}-h${hi}`)}</th>)}</tr></thead>
                <tbody>{rows.map((r, ri) => <tr key={ri}>{r.map((c, ci) => <td key={ci}>{inline(c, `${bi}-${ri}-${ci}`)}</td>)}</tr>)}</tbody></table></div>
              {after.trim() ? <Rich text={after} /> : null}
            </Fragment>
          );
        }
        if (lines.length && lines.every((l) => /^\s*\d+[.)]\s+/.test(l))) {
          return <ol key={bi}>{lines.map((l, li) => <li key={li}>{inline(l.replace(/^\s*\d+[.)]\s+/, ''), `${bi}-${li}`)}</li>)}</ol>;
        }
        if (lines.length && lines.every((l) => /^\s*[-•]\s+/.test(l))) {
          return <ul key={bi}>{lines.map((l, li) => <li key={li}>{inline(l.replace(/^\s*[-•]\s+/, ''), `${bi}-${li}`)}</li>)}</ul>;
        }
        // Mixed paragraph + bullets.
        const paras: ReactNode[] = []; let list: string[] = []; let ordered = false;
        const flush = (k: string) => { if (list.length) { const items = list.map((l, li) => <li key={li}>{inline(l, `${k}-${li}`)}</li>); paras.push(ordered ? <ol key={k}>{items}</ol> : <ul key={k}>{items}</ul>); list = []; } };
        lines.forEach((l, li) => {
          const num = /^\s*\d+[.)]\s+/.test(l); const bul = /^\s*[-•]\s+/.test(l);
          if ((num || bul) && list.length && num !== ordered) flush(`${bi}-x${li}`);
          if (num) { ordered = true; list.push(l.replace(/^\s*\d+[.)]\s+/, '')); }
          else if (bul) { ordered = false; list.push(l.replace(/^\s*[-•]\s+/, '')); }
          else { flush(`${bi}-l${li}`); paras.push(<p key={`${bi}-p${li}`}>{inline(l, `${bi}-${li}`)}</p>); }
        });
        flush(`${bi}-end`);
        return <Fragment key={bi}>{paras}</Fragment>;
      })}
    </div>
  );
}

// A bilingual rich-text block. "both" mode shows English and Chinese side by side.
export function BiRich({ v }: { v: Bi }) {
  const lang = useLang();
  if (lang === 'both') return <div className="bi-cols" key="both"><div><Rich text={v.en} lang="en" /></div><div><Rich text={v.zh} lang="zh-CN" /></div></div>;
  return <Rich key={lang} text={lang === 'zh' ? v.zh : v.en} lang={lang === 'zh' ? 'zh-CN' : 'en'} />;
}

export function Ring({ value, size = 120, stroke = 10, color = 'var(--brand)', children }: { value: number; size?: number; stroke?: number; color?: string; children?: ReactNode }) {
  const r = (size - stroke) / 2; const c = 2 * Math.PI * r; const v = Math.max(0, Math.min(1, value || 0));
  return (
    <div className="ring" style={{ width: size, height: size }}>
      <svg width={size} height={size} aria-hidden>
        <circle cx={size / 2} cy={size / 2} r={r} stroke="var(--surface-2)" strokeWidth={stroke} fill="none" />
        <circle cx={size / 2} cy={size / 2} r={r} stroke={color} strokeWidth={stroke} fill="none" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - v)} style={{ transition: 'stroke-dashoffset .8s ease' }} />
      </svg>
      <div className="lbl">{children}</div>
    </div>
  );
}

export function Bar({ value, color }: { value: number; color?: string }) {
  return <div className="bar"><i style={{ width: `${Math.round(Math.max(0, Math.min(1, value || 0)) * 100)}%`, ...(color ? { ['--c' as string]: color } : {}) }} /></div>;
}

export const LETTERS = 'ABCDEF';
