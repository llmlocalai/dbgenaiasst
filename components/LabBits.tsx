'use client';
// Shared pieces for the hands-on labs: bilingual code blocks with a copy button, and links into the 101 and exam lessons.
import Link from 'next/link';
import { useState } from 'react';
import type { Bi, Code, LabLink } from '@/lib/types';
import { T, pick, useLang } from '@/lib/i18n';

export type LinkTitles = Record<string, Bi>;

export function linkHref(l: Pick<LabLink, 'kind' | 'id' | 'anchor'>): string {
  const hash = l.anchor ? `#${l.anchor}` : '';
  if (l.kind === '101') return `/101/${l.id}/${hash}`;
  if (l.kind === 'exam') return `/learn/${l.id}/${hash}`;
  if (l.kind === 'lab') return `/labs/${l.id}/${hash}`;
  return `/services/${l.id}/`;
}

const KIND: Record<LabLink['kind'], { ico: string; label: Bi }> = {
  '101': { ico: '🧱', label: { en: 'Databricks 101', zh: 'Databricks 入门 101' } },
  exam: { ico: '📘', label: { en: 'Exam lesson', zh: '考试课程' } },
  lab: { ico: '🛠️', label: { en: 'Lab', zh: '实验' } },
  service: { ico: '☁️', label: { en: 'Service', zh: '服务' } },
};
export const kindInfo = (k: LabLink['kind']) => KIND[k];

// Title of a link target, with the section heading when the link points at one.
export function linkTitle(l: LabLink, titles: LinkTitles): { main: Bi; sub?: Bi } {
  const main = titles[`${l.kind}:${l.id}`] ?? { en: l.id, zh: l.id };
  const sub = l.anchor ? titles[`${l.kind}:${l.id}#${l.anchor}`] : undefined;
  return { main, sub };
}

// Full link card: where it goes and why it matters for this lab.
export function LinkCard({ l, titles }: { l: LabLink; titles: LinkTitles }) {
  const { main, sub } = linkTitle(l, titles); const k = KIND[l.kind];
  return (
    <Link href={linkHref(l)} className="card lab-link">
      <div className="row" style={{ gap: 8, alignItems: 'flex-start' }}>
        <span aria-hidden>{k.ico}</span>
        <span className="col" style={{ gap: 2, minWidth: 0 }}>
          <b className="small"><T v={main} /></b>
          {sub && <span className="tiny" style={{ color: 'var(--accent)' }}>§ <T v={sub} /></span>}
          <span className="tiny muted"><T v={l.why} /></span>
        </span>
      </div>
    </Link>
  );
}

// Compact chip for links attached to a single step.
export function LinkChip({ l, titles }: { l: LabLink; titles: LinkTitles }) {
  const lang = useLang(); const { main, sub } = linkTitle(l, titles); const k = KIND[l.kind];
  const label = sub ? pick(sub, lang) : pick(main, lang);
  return <Link href={linkHref(l)} className="chip lab-chip" title={`${pick(main, lang)} · ${pick(l.why, lang)}`}>{k.ico} {label}</Link>;
}

const LANG_LABEL: Record<string, string> = { python: 'Python', sql: 'SQL', bash: 'Shell', yaml: 'YAML', toml: 'TOML', json: 'JSON', text: 'Text' };

// Code block. A Bi code pair has the same code with translated comments; in "both" mode the reader picks the comment language.
export function CodeBlock({ code, lang: codeLang, label }: { code: Code; lang?: string; label?: Bi }) {
  const lang = useLang();
  const bi = typeof code !== 'string';
  const [side, setSide] = useState<'en' | 'zh'>('en');
  const [copied, setCopied] = useState(false);
  const which = lang === 'both' ? side : lang === 'zh' ? 'zh' : 'en';
  const text = typeof code === 'string' ? code : code[which] || code.en;
  const copy = async () => { try { await navigator.clipboard.writeText(text); setCopied(true); setTimeout(() => setCopied(false), 1500); } catch { /* clipboard blocked */ } };
  return (
    <div className="lab-code">
      <div className="lab-code-bar">
        <span className="tiny">{label ? <T v={label} /> : LANG_LABEL[codeLang ?? 'text'] ?? codeLang}</span>
        <span className="row" style={{ gap: 6 }}>
          {bi && lang === 'both' && <span className="row" style={{ gap: 2 }} role="group" aria-label="Comment language">
            <button className={`chip ${side === 'en' ? 'on' : ''}`} onClick={() => setSide('en')}>EN</button>
            <button className={`chip ${side === 'zh' ? 'on' : ''}`} onClick={() => setSide('zh')}>中文</button>
          </span>}
          <button className="chip" onClick={copy} aria-live="polite">{copied ? '✓' : '⧉'} <T v={copied ? { en: 'Copied', zh: '已复制' } : { en: 'Copy', zh: '复制' }} /></button>
        </span>
      </div>
      <pre className="code"><code>{text}</code></pre>
    </div>
  );
}

export const LEVEL: Record<1 | 2 | 3, Bi> = {
  1: { en: 'Starter', zh: '入门' },
  2: { en: 'Practitioner', zh: '进阶' },
  3: { en: 'Challenge', zh: '挑战' },
};
export const levelStars = (n: 1 | 2 | 3) => '★'.repeat(n) + '☆'.repeat(3 - n);
