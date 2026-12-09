'use client';
import type { Bi } from '@/lib/types';
import { T } from '@/lib/i18n';

export function PageHead({ eyebrow, title, sub, children }: { eyebrow?: Bi; title: Bi; sub?: Bi; children?: React.ReactNode }) {
  return (
    <header style={{ marginBottom: 22 }} className="rise">
      {eyebrow && <div className="eyebrow"><T v={eyebrow} /></div>}
      <h1 style={{ marginTop: 6 }}><T v={title} /></h1>
      {sub && <p className="muted" style={{ maxWidth: 820 }}><T v={sub} /></p>}
      {children}
    </header>
  );
}
