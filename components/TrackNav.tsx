'use client';
// "All lessons in this track": a one-line bar under a lesson's header that opens the full list,
// so any lesson in the track is one click away (not only previous / next).
import Link from 'next/link';
import { useGame } from '@/lib/store';
import { useHydrated } from '@/lib/useHydrated';
import { T } from '@/lib/i18n';
import type { Bi } from '@/lib/types';

export interface TrackItem { id: string; title: Bi; tag?: string }

export default function TrackNav({ items, current, base, label, icon }: { items: TrackItem[]; current: string; base: string; label: Bi; icon: string }) {
  const h = useHydrated();
  const lessons = useGame((s) => s.lessons);
  const i = items.findIndex((x) => x.id === current);
  if (items.length < 2) return null;
  return (
    <details className="track-nav">
      <summary>
        <span>{icon} <T v={label} /></span>
        <span className="dim"><T v={{ en: `${i + 1} of ${items.length}`, zh: `第 ${i + 1} 个，共 ${items.length} 个` }} /></span>
        <span className="track-nav-open"><T v={{ en: 'Show all', zh: '显示全部' }} /> ▾</span>
      </summary>
      <ol className="track-nav-list">
        {items.map((x, k) => {
          const seen = h && (lessons[x.id]?.read?.length ?? 0) > 0;
          return (
            <li key={x.id}>
              <Link href={`${base}/${x.id}/`} className={x.id === current ? 'on' : ''} aria-current={x.id === current ? 'page' : undefined}>
                <span className="track-nav-n">{seen && x.id !== current ? '✓' : x.tag ?? k + 1}</span>
                <span><T v={x.title} /></span>
              </Link>
            </li>
          );
        })}
      </ol>
    </details>
  );
}
