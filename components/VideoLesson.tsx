'use client';
// Video & deep-dive tab: the narrated lesson as a video (Cloudflare R2 player when NEXT_PUBLIC_MEDIA_BASE is set,
// else the YouTube embed once uploaded), the same narration as an audio file with chapter jumps, and the full
// bilingual transcript with every slide's content.
import { useEffect, useRef, useState } from 'react';
import R2VideoPlayer, { type R2PlayerHandle } from './R2VideoPlayer';
import type { Bi, VideoLesson as VL, VideoMedia, VideoScene } from '@/lib/types';
import { T, useLang } from '@/lib/i18n';

type L = 'en' | 'zh';
// Deep-dive MP3s live in object storage (Cloudflare R2) when NEXT_PUBLIC_MEDIA_BASE is set; otherwise under public/audio.
const MEDIA_BASE = (process.env.NEXT_PUBLIC_MEDIA_BASE ?? '').replace(/\/+$/, '');
const deepAudioUrl = (id: string, lang: L) => (MEDIA_BASE ? `${MEDIA_BASE}/deep/${id}.${lang}.mp3` : `/audio/deep/${id}.${lang}.mp3`);
const fmt = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

function SceneVisual({ sc }: { sc: VideoScene }) {
  const v = sc.visual as Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
  if (sc.kind === 'bullets' || sc.kind === 'callout')
    return <ul className={sc.kind === 'callout' ? 'trap-list' : ''}>{(v.items as Bi[]).map((x, i) => <li key={i}><T v={x} /></li>)}</ul>;
  if (sc.kind === 'title')
    return <div className="col" style={{ gap: 6 }}><div className="muted"><T v={v.subtitle as Bi} /></div><div className="row">{(v.chips as Bi[] ?? []).map((c, i) => <span key={i} className="chip"><T v={c} /></span>)}</div></div>;
  if (sc.kind === 'table')
    return <div style={{ overflowX: 'auto' }}><table className="cmp"><thead><tr>{(v.columns as Bi[]).map((c, i) => <th key={i}><T v={c} /></th>)}</tr></thead>
      <tbody>{(v.rows as Bi[][]).map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j}><T v={c} /></td>)}</tr>)}</tbody></table></div>;
  if (sc.kind === 'code') return <pre className="code" style={{ overflowX: 'auto' }}><code>{v.code as string}</code></pre>;
  if (sc.kind === 'map') {
    const d = v.diagram as { nodes: { id: string; label: Bi }[]; edges: { from: string; to: string; label?: Bi }[] };
    const name = Object.fromEntries(d.nodes.map((n) => [n.id, n.label]));
    return <ol className="small">{d.edges.map((e, i) => <li key={i}><T v={name[e.from]} /> → <T v={name[e.to]} />{e.label && <span className="muted"> (<T v={e.label} />)</span>}</li>)}</ol>;
  }
  if (sc.kind === 'flow')
    return <ol className="small">{(v.stages as { label: Bi; detail: Bi }[]).map((st, i) => <li key={i}><b><T v={st.label} /></b> <span className="muted">· <T v={st.detail} /></span></li>)}</ol>;
  if (sc.kind === 'quiz')
    return <div className="col" style={{ gap: 6 }}><b><T v={v.q as Bi} /></b>{(v.options as Bi[]).map((o, i) => <div key={i} className="small">{'ABCD'[i]}. <T v={o} />{i === v.answer && ' ✓'}</div>)}</div>;
  return null;
}

export default function VideoLesson({ video, media }: { video: VL; media: VideoMedia }) {
  const lang = useLang();
  const [L, setL] = useState<L>(lang === 'zh' ? 'zh' : 'en');
  const [audioOk, setAudioOk] = useState(true);
  // The saved language arrives after hydration, so follow it when it changes; a new language gets a fresh audio attempt.
  useEffect(() => { setL(lang === 'zh' ? 'zh' : 'en'); }, [lang]);
  useEffect(() => { setAudioOk(true); }, [L]);
  const audio = useRef<HTMLAudioElement>(null);
  const player = useRef<R2PlayerHandle>(null);
  // R2 video per language; a load error falls back to YouTube (if uploaded) or a "not uploaded yet" note.
  const [r2Failed, setR2Failed] = useState<Record<L, boolean>>({ en: false, zh: false });
  const r2 = !!MEDIA_BASE && !r2Failed[L];
  // Video chapters share one timeline for both languages; labels are stored as "English · 中文".
  const vCh = (media.chapters?.video?.chapters ?? []).map(([t, name]) => [t, name.split(' · ')[L === 'zh' ? 1 : 0] ?? name] as [number, string]);
  const vChapters = vCh.filter(([, title], i, all) => i === 0 || title !== all[i - 1][1]);
  const yt = media.youtube?.both ?? media.youtube?.[L];
  const dual = !!media.youtube?.both;
  const rawCh = media.chapters?.[L];
  // Consecutive scenes often share a title; show one jump button per distinct chapter.
  const ch = rawCh ? { ...rawCh, chapters: rawCh.chapters.filter(([, title], i, all) => i === 0 || title !== all[i - 1][1]) } : undefined;
  const jump = (t: number) => { const a = audio.current; if (!a) return; a.currentTime = t; void a.play(); };
  const seekVideo = (t: number) => player.current?.seek(t);
  // The video's own length; the deep-dive audio is a separate, longer audiobook with its own chapters.
  const vSec = media.chapters?.video?.seconds;
  const words = video.scenes.reduce((n, s) => n + s.lines.reduce((m, l) => m + l.en.split(' ').length, 0), 0);
  return (
    <div className="stack">
      <div className="card pad-lg col" style={{ gap: 12 }}>
        <div className="row" style={{ justifyContent: 'space-between' }}>
          <h2 style={{ margin: 0 }}>🎬 <T v={{ en: 'Narrated video lesson', zh: '讲解视频课' }} /></h2>
          <div className="row">
            <button className={`btn ${L === 'en' ? 'primary' : ''}`} onClick={() => setL('en')}>English</button>
            <button className={`btn ${L === 'zh' ? 'primary' : ''}`} onClick={() => setL('zh')}>中文</button>
          </div>
        </div>
        <div className="muted small"><T v={{ en: `${video.scenes.length} chapters · about ${vSec ? Math.round(vSec / 60) : Math.round(words / 150)} minutes · slides, animated course maps and code walk-throughs`, zh: `${video.scenes.length} 个章节 · 约 ${vSec ? Math.round(vSec / 60) : Math.round(words / 150)} 分钟 · 幻灯片、动态课程流程图与代码讲解` }} /></div>
        {r2 && (
          <R2VideoPlayer ref={player} base={MEDIA_BASE} id={video.id} lang={L} title={L === 'zh' ? video.title.zh : video.title.en}
            onFail={() => setR2Failed((f) => ({ ...f, [L]: true }))} />
        )}
        {r2 && vChapters.length > 0 && <div className="row">{vChapters.map(([t, title], i) => <button key={i} className="chip" onClick={() => seekVideo(t)}>{fmt(t)} {title}</button>)}</div>}
        {!r2 && yt ? (
          <div style={{ position: 'relative', paddingTop: '56.25%', borderRadius: 14, overflow: 'hidden', background: '#000' }}>
            <iframe src={`https://www.youtube-nocookie.com/embed/${yt}?rel=0&hl=${L === 'zh' ? 'zh-CN' : 'en'}&cc_lang_pref=${L === 'zh' ? 'zh-Hans' : 'en'}`} title={L === 'zh' ? video.title.zh : video.title.en} allow="accelerometer; encrypted-media; picture-in-picture; fullscreen" allowFullScreen style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', border: 0 }} />
          </div>
        ) : null}
        {!r2 && yt && dual && (
          <div className="muted small"><T v={{ en: 'One video, two voices: in the player open ⚙ Settings → Audio track to switch English / 中文, and CC for subtitles in either language.', zh: '一个视频，两种配音：在播放器中打开 ⚙ 设置 → 音轨，可切换 English / 中文；点 CC 可选择任一语言字幕。' }} /></div>
        )}
        {!r2 && !yt && (
          <div className="muted small card" style={{ background: 'var(--surface-2)' }}><T v={{ en: 'The video for this language has not been uploaded yet. The deep-dive audio below covers the same lesson in more depth, and the full transcript follows.', zh: '该语言的视频尚未上传。下方的深度讲解音频更深入地讲解同一课，并附完整讲稿。' }} /></div>
        )}
      </div>

      <div className="card pad-lg col" style={{ gap: 10 }}>
        <h3 style={{ margin: 0 }}>🎧 <T v={{ en: 'Deep-dive audio', zh: '深度讲解音频' }} /></h3>
        {audioOk ? <audio ref={audio} controls preload="metadata" src={deepAudioUrl(video.id, L)} onError={() => setAudioOk(false)} style={{ width: '100%' }} />
          : <div className="muted small"><T v={{ en: 'Audio not rendered yet (run scripts/build_audiobook.py).', zh: '音频尚未生成（运行 scripts/build_audiobook.py）。' }} /></div>}
        {ch && audioOk && <div className="row">{ch.chapters.map(([t, title], i) => <button key={i} className="chip" onClick={() => jump(t)}>{fmt(t)} {title}</button>)}</div>}
        {audioOk && <a className="chip" href={deepAudioUrl(video.id, L)} download={`DB GenAI ${video.id} deep dive (${L}).mp3`}>⬇ MP3</a>}
      </div>

      <div className="card pad-lg col" style={{ gap: 18 }}>
        <h3 style={{ margin: 0 }}>📜 <T v={{ en: 'Full transcript', zh: '完整讲稿' }} /></h3>
        {video.scenes.map((sc, i) => (
          <section key={sc.id} className="col" style={{ gap: 8, borderTop: i ? '1px solid var(--border)' : 0, paddingTop: i ? 14 : 0 }}>
            {/* Scene i starts at video chapter i; the deep-dive audio has its own chapters, so there is no jump without the R2 player. */}
            <h4 style={{ margin: 0 }}>{i + 1}. <T v={sc.title} />{r2 && vCh[i] && <button className="chip" style={{ marginLeft: 8 }} onClick={() => seekVideo(vCh[i][0])}>▶ {fmt(vCh[i][0])}</button>}</h4>
            <SceneVisual sc={sc} />
            {sc.lines.map((l, j) => <p key={j} style={{ margin: 0 }}><T v={{ en: l.en, zh: l.zh }} /></p>)}
          </section>
        ))}
      </div>
    </div>
  );
}
