'use client';
// Counts focused study time (tab visible, recent interaction) into today's log.
import { useEffect } from 'react';
import { useGame } from '@/lib/store';

export default function StudyTimer() {
  useEffect(() => {
    let last = Date.now();
    const poke = () => { last = Date.now(); };
    const evs = ['pointerdown', 'keydown', 'scroll', 'mousemove'] as const;
    evs.forEach((e) => window.addEventListener(e, poke, { passive: true }));
    const iv = setInterval(() => {
      if (document.visibilityState === 'visible' && Date.now() - last < 120_000) useGame.getState().bump('seconds', 30);
    }, 30_000);
    return () => { clearInterval(iv); evs.forEach((e) => window.removeEventListener(e, poke)); };
  }, []);
  return null;
}
