'use client';
// Podcast-style audio lesson: a two-host conversation (host A, architect B) with EN / 中文 / EN→中 playback,
// speed, resume, a synchronized transcript and MP3 downloads. Plays the pre-recorded neural MP3s
// (Chinese: natural female Mandarin, zh-CN-XiaoxiaoNeural) and falls back to the browser's speech engine.
import { useCallback, useEffect, useRef, useState } from 'react';
import type { PodLine } from '@/lib/types';
import { useGame } from '@/lib/store';
import { T, useLang } from '@/lib/i18n';
import { voicesFor } from '@/lib/voices';
import CUES from '@/content/audio-cues.json';
import { useMp3Playback, useTtsPlayback, type Cue, type Mode } from './audioPlayback';

const posKey = (id: string) => `dbg-audio-pos-${id}`;
const cueTable = CUES as unknown as Record<string, Cue[]>;

export default function AudioLesson({ id, lines, onComplete }: { id: string; lines: PodLine[]; onComplete?: () => void }) {
  const ui = useLang();
  const speed = useGame((s) => s.speed); const set = useGame((s) => s.set);
  const [mode, setMode] = useState<Mode>(ui);
  const [cur, setCur] = useState(0);
  const [playing, setPlaying] = useState(false);
  const curRef = useRef(0); const boxRef = useRef<HTMLDivElement>(null);
  const cues = { en: cueTable[`${id}.en`] ?? [], zh: cueTable[`${id}.zh`] ?? [] };
  const hasMp3 = cues.en.length === lines.length && cues.zh.length === lines.length && lines.length > 0;

  const onLine = useCallback((i: number) => {
    curRef.current = i; setCur(i);
    try { localStorage.setItem(posKey(id), String(i)); } catch { /* storage blocked */ }
  }, [id]);
  const onEnd = useCallback(() => {
    setPlaying(false);
    try { localStorage.removeItem(posKey(id)); } catch { /* ignore */ }
    onComplete?.();
  }, [id, onComplete]);
  const opts = { id, lines, mode, speed, onLine, onEnd };
  const mp3 = useMp3Playback(opts, cues, hasMp3);
  const tts = useTtsPlayback(opts);
  const engine = hasMp3 ? mp3 : tts;

  useEffect(() => {
    try { const p = Number(localStorage.getItem(posKey(id)) || 0); if (p > 0 && p < lines.length) { setCur(p); curRef.current = p; } } catch { /* storage blocked */ }
  }, [id, lines.length]);

  const run = (from: number) => { setPlaying(true); engine.play(from); };
  const pause = () => { setPlaying(false); engine.pause(); };
  const jump = (i: number) => { const n = Math.max(0, Math.min(lines.length - 1, i)); curRef.current = n; setCur(n); if (playing) engine.play(n); };

  useEffect(() => {
    const box = boxRef.current; const el = box?.querySelector<HTMLElement>(`[data-i="${cur}"]`);
    if (box && el) box.scrollTo({ top: el.offsetTop - box.offsetTop - 80, behavior: 'smooth' });
  }, [cur]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key === ' ' || e.key === 'k') { e.preventDefault(); if (playing) pause(); else run(curRef.current); }
      if (e.key === 'ArrowRight' || e.key === 'l') jump(curRef.current + 1);
      if (e.key === 'ArrowLeft' || e.key === 'j') jump(curRef.current - 1);
    };
    window.addEventListener('keydown', onKey); return () => window.removeEventListener('keydown', onKey);
  });
  useEffect(() => { if (playing) engine.play(curRef.current); }, [mode]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!engine.supported) return <div className="notice"><T v={{ en: 'This browser cannot play audio. Read the transcript below.', zh: '此浏览器无法播放音频，请阅读下方文字稿。' }} /></div>;
  const zhMissing = !hasMp3 && mode !== 'en' && voicesFor('zh').length === 0;
  return (
    <div className="col">
      <div className="card player">
        <div className="row between">
          <div className="row">
            <button className="btn sm" onClick={() => jump(cur - 1)} aria-label="Previous line">⏮</button>
            {playing ? <button className="btn primary" onClick={pause} aria-label="Pause">⏸ <T v={{ en: 'Pause', zh: '暂停' }} /></button>
              : <button className="btn primary" onClick={() => run(cur)} aria-label="Play">▶ <T v={cur > 0 ? { en: 'Resume', zh: '继续' } : { en: 'Play', zh: '播放' }} /></button>}
            <button className="btn sm" onClick={() => jump(cur + 1)} aria-label="Next line">⏭</button>
            <button className="btn ghost sm" onClick={() => { pause(); jump(0); }} aria-label="Restart">↺</button>
          </div>
          <div className="row">
            <div className="seg" role="group" aria-label="Narration language">
              {(['en', 'zh', 'both'] as Mode[]).map((m) => <button key={m} className={mode === m ? 'on' : ''} onClick={() => setMode(m)}>{m === 'en' ? 'EN' : m === 'zh' ? '中文' : 'EN→中'}</button>)}
            </div>
            <select value={speed} onChange={(e) => set({ speed: Number(e.target.value) })} aria-label="Playback speed" style={{ padding: '6px 10px' }}>
              {[0.75, 0.9, 1, 1.15, 1.3, 1.5, 1.75, 2].map((v) => <option key={v} value={v}>{v}×</option>)}
            </select>
          </div>
        </div>
        <div className="bar" style={{ marginTop: 12, cursor: 'pointer' }} onClick={(e) => { const r = (e.currentTarget as HTMLElement).getBoundingClientRect(); jump(Math.floor(((e.clientX - r.left) / r.width) * lines.length)); }}>
          <i style={{ width: `${((cur + (playing ? 0.5 : 0)) / lines.length) * 100}%` }} />
        </div>
        <div className="row between tiny muted" style={{ marginTop: 6 }}>
          <span><T v={{ en: `Line ${cur + 1} of ${lines.length}`, zh: `第 ${cur + 1} / ${lines.length} 句` }} /></span>
          {hasMp3 ? (
            <span className="row" style={{ gap: 6 }}>
              <span>⬇ MP3:</span>
              <a className="chip" href={`/audio/${id}.zh.mp3`} download={`DB GenAI Lesson ${id} (中文).mp3`}>中文 普通话</a>
              <a className="chip" href={`/audio/${id}.en.mp3`} download={`DB GenAI Lesson ${id} (English).mp3`}>English</a>
            </span>
          ) : <span className="hide-sm"><span className="kbd">Space</span> play/pause · <span className="kbd">←</span><span className="kbd">→</span> line</span>}
        </div>
        {hasMp3 && <div className="tiny dim" style={{ marginTop: 6 }}><T v={{ en: 'Neural voices: Mandarin Chinese by Xiaoxiao (natural female), English by Ava and Andrew.', zh: '神经语音：中文为晓晓（自然女声，普通话），英文为 Ava 与 Andrew。' }} /></div>}
        {zhMissing && <div className="notice" style={{ marginTop: 10 }}><T v={{ en: 'No Mandarin voice is installed on this device; the browser may skip or mispronounce Chinese lines. On Windows add a Chinese (Simplified) speech pack.', zh: '此设备未安装普通话语音，浏览器可能跳过或读错中文。Windows 可在设置中添加“中文（简体）”语音包。' }} /></div>}
      </div>
      <div ref={boxRef} className="col" style={{ maxHeight: 520, overflowY: 'auto', gap: 4, padding: 2 }}>
        {lines.map((l, i) => (
          <div key={i} data-i={i} className={`line ${i === cur ? 'cur' : ''}`} onClick={() => jump(i)}>
            <div className={`spk ${l.speaker}`}>{l.speaker === 'A' ? 'Host · 主持人' : 'Architect · 架构师'}</div>
            {mode !== 'zh' && <div>{l.en}</div>}
            {mode !== 'en' && <div lang="zh-CN" className={mode === 'both' ? 'muted' : ''}>{l.zh}</div>}
          </div>
        ))}
      </div>
    </div>
  );
}
