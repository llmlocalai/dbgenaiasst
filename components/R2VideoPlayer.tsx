'use client';
// HTML5 player for lesson videos hosted on Cloudflare R2: <MEDIA>/video/<id>.<lang>.mp4 with EN/中文 VTT captions.
// Switching language swaps the source and keeps the playback position; chapter buttons and speed are controlled here.
import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';

type L = 'en' | 'zh';
export interface R2PlayerHandle { seek: (t: number) => void }
const SPEEDS = [0.75, 1, 1.25, 1.5, 2];

interface Props { base: string; id: string; lang: L; title: string; onFail: () => void }

const R2VideoPlayer = forwardRef<R2PlayerHandle, Props>(function R2VideoPlayer({ base, id, lang, title, onFail }, ref) {
  const v = useRef<HTMLVideoElement>(null);
  const resume = useRef<{ t: number; play: boolean } | null>(null);
  const [rate, setRate] = useState(1);
  const src = `${base}/video/${id}.${lang}.mp4`;

  useImperativeHandle(ref, () => ({
    seek: (t: number) => { const el = v.current; if (!el) return; el.currentTime = t; void el.play().catch(() => undefined); },
  }), []);

  // Remember where we were before the source changes, so the other language picks up at the same moment.
  const prevSrc = useRef(src);
  if (prevSrc.current !== src) {
    const el = v.current;
    resume.current = el ? { t: el.currentTime, play: !el.paused } : null;
    prevSrc.current = src;
  }

  const showCaptions = () => {
    const el = v.current;
    if (!el) return;
    Array.from(el.textTracks).forEach((tr) => { tr.mode = tr.language === lang ? 'showing' : 'disabled'; });
  };
  useEffect(showCaptions, [lang]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (v.current) v.current.playbackRate = rate; }, [rate]);

  const onLoaded = () => {
    const el = v.current;
    if (!el) return;
    el.playbackRate = rate;
    showCaptions();
    const r = resume.current;
    resume.current = null;
    if (r && r.t > 0) {
      el.currentTime = Math.min(r.t, el.duration || r.t);
      if (r.play) void el.play().catch(() => undefined);
    }
  };

  return (
    <div className="col" style={{ gap: 8 }}>
      <video ref={v} key={id} src={src} controls preload="metadata" playsInline crossOrigin="anonymous" title={title}
        onLoadedMetadata={onLoaded} onError={onFail}
        style={{ width: '100%', aspectRatio: '16 / 9', background: '#000', borderRadius: 14, display: 'block' }}>
        <track kind="subtitles" srcLang="en" label="English" src={`${base}/video/${id}.en.vtt`} default={lang === 'en'} />
        <track kind="subtitles" srcLang="zh" label="中文" src={`${base}/video/${id}.zh.vtt`} default={lang === 'zh'} />
      </video>
      <div className="row small" style={{ gap: 6, alignItems: 'center' }}>
        <span className="muted">{lang === 'zh' ? '播放速度' : 'Speed'}</span>
        {SPEEDS.map((s) => (
          <button key={s} className={`chip ${s === rate ? 'on' : ''}`} aria-pressed={s === rate} onClick={() => setRate(s)}>{s}×</button>
        ))}
      </div>
    </div>
  );
});

export default R2VideoPlayer;
