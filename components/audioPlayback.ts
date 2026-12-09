'use client';
// Two playback engines behind one interface:
// useMp3Playback plays the pre-recorded neural MP3s (Mandarin: zh-CN-XiaoxiaoNeural) using per-line cues;
// useTtsPlayback falls back to the browser speech engine when a lesson has no MP3.
import { useCallback, useEffect, useRef, useState } from 'react';
import type { PodLine } from '@/lib/types';
import { voicesFor } from '@/lib/voices';

export type Mode = 'en' | 'zh' | 'both';
export type Cue = [number, number];
export interface Playback { play: (from: number) => void; pause: () => void; supported: boolean }
interface Opts { id: string; lines: PodLine[]; mode: Mode; speed: number; onLine: (i: number) => void; onEnd: () => void }

export function useMp3Playback({ id, lines, mode, speed, onLine, onEnd }: Opts, cues: Record<'en' | 'zh', Cue[]>, enabled: boolean): Playback {
  const el = useRef<Record<'en' | 'zh', HTMLAudioElement | null>>({ en: null, zh: null });
  const seg = useRef<{ i: number; lang: 'en' | 'zh' } | null>(null);
  const live = useRef({ mode, speed, onLine, onEnd, cues, n: lines.length });
  live.current = { mode, speed, onLine, onEnd, cues, n: lines.length };

  const stop = useCallback(() => { seg.current = null; el.current.en?.pause(); el.current.zh?.pause(); }, []);
  const start = useCallback((i: number, lang: 'en' | 'zh') => {
    const a = el.current[lang]; const other = el.current[lang === 'en' ? 'zh' : 'en'];
    if (!a) return;
    other?.pause();
    seg.current = { i, lang }; live.current.onLine(i);
    const go = () => { a.currentTime = live.current.cues[lang][i][0]; a.playbackRate = live.current.speed; a.play().catch(() => { seg.current = null; }); };
    if (a.readyState >= 1) go(); else { a.addEventListener('loadedmetadata', go, { once: true }); a.load(); }
  }, []);
  const finish = useCallback(() => { stop(); live.current.onEnd(); }, [stop]);
  const next = useCallback((s: { i: number; lang: 'en' | 'zh' }) => {
    const { mode: m, n } = live.current;
    if (m === 'both' && s.lang === 'en') return start(s.i, 'zh');
    if (s.i + 1 >= n) return finish();
    start(s.i + 1, m === 'zh' ? 'zh' : 'en');
  }, [start, finish]);

  useEffect(() => {
    if (!enabled) return;
    const make = (lang: 'en' | 'zh') => {
      const a = new Audio(); a.preload = 'metadata'; a.src = `/audio/${id}.${lang}.mp3`;
      a.ontimeupdate = () => {
        const s = seg.current; if (!s || s.lang !== lang) return;
        const c = live.current.cues[lang]; const t = a.currentTime;
        if (live.current.mode === 'both') { if (t >= c[s.i][1]) next(s); return; }
        let i = s.i; while (i + 1 < c.length && t >= c[i + 1][0] - 0.05) i++;
        if (i !== s.i) { seg.current = { i, lang }; live.current.onLine(i); }
      };
      a.onended = () => { const s = seg.current; if (s && s.lang === lang) { if (live.current.mode === 'both' && lang === 'en') next(s); else finish(); } };
      return a;
    };
    el.current = { en: make('en'), zh: make('zh') };
    return () => { for (const a of [el.current.en, el.current.zh]) { if (a) { a.pause(); a.removeAttribute('src'); a.load(); } } seg.current = null; };
  }, [id, enabled, next, finish]);
  useEffect(() => { for (const a of [el.current.en, el.current.zh]) if (a) a.playbackRate = speed; }, [speed]);

  const play = useCallback((from: number) => start(from, live.current.mode === 'zh' ? 'zh' : 'en'), [start]);
  return { play, pause: stop, supported: true };
}

export function useTtsPlayback({ id, lines, mode, speed, onLine, onEnd }: Opts): Playback {
  const [supported, setSupported] = useState(true);
  const [, setVoices] = useState(0);
  const playing = useRef(false);
  const gen = useRef(0); // each play() gets a generation, so a paused loop never resumes alongside a new one
  const live = useRef({ mode, speed, onLine, onEnd }); live.current = { mode, speed, onLine, onEnd };
  useEffect(() => {
    if (typeof speechSynthesis === 'undefined') { setSupported(false); return; }
    const on = () => setVoices((n) => n + 1);
    speechSynthesis.addEventListener?.('voiceschanged', on);
    return () => { speechSynthesis.removeEventListener?.('voiceschanged', on); speechSynthesis.cancel(); };
  }, [id]);
  const say = (text: string, lang: 'en' | 'zh', speaker: 'A' | 'B') => new Promise<void>((resolve) => {
    const u = new SpeechSynthesisUtterance(text); const vs = voicesFor(lang);
    // Chinese: both speakers use the best natural female Mandarin voice, told apart by pitch.
    const v = lang === 'zh' ? vs[0] : speaker === 'A' || !vs[1] ? vs[0] : vs[1];
    if (v) u.voice = v;
    u.lang = lang === 'zh' ? 'zh-CN' : 'en-US'; u.rate = live.current.speed; u.pitch = speaker === 'A' ? 1.06 : 0.97;
    u.onend = () => resolve(); u.onerror = () => resolve();
    speechSynthesis.speak(u);
  });
  const play = useCallback(async (from: number) => {
    speechSynthesis.cancel(); playing.current = true; const g = ++gen.current;
    const alive = () => playing.current && gen.current === g;
    for (let i = from; i < lines.length; i++) {
      if (!alive()) return;
      live.current.onLine(i);
      const l = lines[i]; const m = live.current.mode;
      if (m !== 'zh') await say(l.en, 'en', l.speaker);
      if (!alive()) return;
      if (m !== 'en') await say(l.zh, 'zh', l.speaker);
    }
    if (alive()) { playing.current = false; live.current.onEnd(); }
  }, [lines]); // eslint-disable-line react-hooks/exhaustive-deps
  const pause = useCallback(() => { playing.current = false; gen.current++; if (typeof speechSynthesis !== 'undefined') speechSynthesis.cancel(); }, []);
  return { play, pause, supported };
}
