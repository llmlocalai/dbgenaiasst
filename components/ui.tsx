'use client';
// Shared presentational pieces: rich text, bilingual blocks, rings, bars.
import { Fragment, type ReactNode } from 'react';
import type { Bi } from '@/lib/types';
import { useLang } from '@/lib/i18n';

// Inline: **bold** and `code`.
function inline(s: string, key: string): ReactNode[] {
  const out: ReactNode[] = [];
  const re = /(\*\*[^*]+\*\*|`[^`]+`)/g;
  let last = 0; let m: RegExpExecArray | null; let i = 0;
  while ((m = re.exec(s))) {
    if (m.index > last) out.push(s.slice(last, m.index));
    const tok = m[0];
    out.push(tok.startsWith('**') ? <strong key={`${key}-${i++}`}>{tok.slice(2, -2)}</strong> : <code key={`${key}-${i++}`}>{tok.slice(1, -1)}</code>);
    last = m.index + tok.length;
  }
  if (last < s.length) out.push(s.slice(last));
  return out;
}

// Block: paragraphs separated by blank lines; "- " bullet lines become lists.
export function Rich({ text, lang }: { text: string; lang?: string }) {
  const blocks = (text || '').replace(/\r/g, '').split(/\n\s*\n/);
  return (
    <div className="prose" lang={lang}>
      {blocks.map((b, bi) => {
        const lines = b.split('\n').filter((l) => l.trim());
        if (lines.length && lines.every((l) => /^\s*[-•]\s+/.test(l))) {
          return <ul key={bi}>{lines.map((l, li) => <li key={li}>{inline(l.replace(/^\s*[-•]\s+/, ''), `${bi}-${li}`)}</li>)}</ul>;
        }
        // Mixed paragraph + bullets.
        const paras: ReactNode[] = []; let list: string[] = [];
        const flush = (k: string) => { if (list.length) { paras.push(<ul key={k}>{list.map((l, li) => <li key={li}>{inline(l, `${k}-${li}`)}</li>)}</ul>); list = []; } };
        lines.forEach((l, li) => {
          if (/^\s*[-•]\s+/.test(l)) list.push(l.replace(/^\s*[-•]\s+/, ''));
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
  if (lang === 'both') return <div className="bi-cols"><div><Rich text={v.en} lang="en" /></div><div><Rich text={v.zh} lang="zh-CN" /></div></div>;
  return <Rich text={lang === 'zh' ? v.zh : v.en} lang={lang === 'zh' ? 'zh-CN' : 'en'} />;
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
