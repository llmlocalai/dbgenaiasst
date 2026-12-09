'use client';
// Chat UI for the AI tutor: Socratic / explain / quiz modes, adjustable depth, weak-area context.
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import type { Outline } from '@/lib/content';
import { useGame } from '@/lib/store';
import { useHydrated } from '@/lib/useHydrated';
import { T, pick, useLang } from '@/lib/i18n';
import { track } from '@/lib/events';
import { masteryBy, type QMeta } from '@/lib/analytics';
import { Rich } from './ui';

type Msg = { role: 'user' | 'assistant'; content: string; sources?: { id: string; link: string }[]; offline?: string };
type Mode = 'socratic' | 'explain' | 'quiz';
type Depth = 'quick' | 'standard' | 'deep';
const STORE = 'dbg-tutor-chat';
const MODES: { id: Mode; icon: string; label: { en: string; zh: string } }[] = [
  { id: 'socratic', icon: '🧭', label: { en: 'Socratic', zh: '苏格拉底式' } },
  { id: 'explain', icon: '📖', label: { en: 'Explain', zh: '讲解' } },
  { id: 'quiz', icon: '❓', label: { en: 'Quiz me', zh: '考考我' } },
];
const DEPTHS: { id: Depth; label: { en: string; zh: string } }[] = [
  { id: 'quick', label: { en: 'Quick', zh: '简要' } }, { id: 'standard', label: { en: 'Standard', zh: '标准' } }, { id: 'deep', label: { en: 'Deep dive', zh: '深入' } },
];
const STARTERS = [
  { en: 'When should I use Agent Bricks Knowledge Assistant instead of building my own RAG agent?', zh: '什么时候应该使用 Agent Bricks Knowledge Assistant，而不是自建 RAG 智能体？' },
  { en: 'Compare Provisioned Throughput, on-demand, batch, and cross-Region inference.', zh: '比较预置吞吐量、按需、批处理和跨区域推理。' },
  { en: 'Which MLflow judges need ground truth, and which do not?', zh: '哪些 MLflow 评审器需要真实标签（ground truth），哪些不需要？' },
  { en: 'Explain how to trace and debug a slow agent built on AgentCore.', zh: '讲解如何追踪和调试基于 AgentCore 构建的慢速智能体。' },
];

export default function TutorClient({ outline, index }: { outline: Outline; index: QMeta[] }) {
  const lang = useLang(); const L = lang === 'zh' ? 'zh' : 'en';
  const h = useHydrated(); const items = useGame((s) => s.items);
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [input, setInput] = useState(''); const [busy, setBusy] = useState(false);
  const [mode, setMode] = useState<Mode>('socratic'); const [depth, setDepth] = useState<Depth>('standard');
  const [task, setTask] = useState('');
  const endRef = useRef<HTMLDivElement>(null);
  const tm = masteryBy(index, h ? items : {}, 'task');
  const weak = Object.entries(tm).filter(([, m]) => m.n >= 3).sort((a, b) => a[1].raw - b[1].raw).slice(0, 3).map(([k]) => k);

  useEffect(() => {
    try { const saved = sessionStorage.getItem(STORE); if (saved) setMsgs(JSON.parse(saved)); } catch { /* ignore */ }
    const p = new URL(location.href).searchParams; const t = p.get('task'); const q = p.get('q');
    if (t && /^\d\.\d$/.test(t)) setTask(t);
    if (q) setInput(q.slice(0, 1500));
  }, []);
  useEffect(() => { try { sessionStorage.setItem(STORE, JSON.stringify(msgs.slice(-30))); } catch { /* ignore */ } endRef.current?.scrollIntoView({ block: 'end', behavior: 'smooth' }); }, [msgs]);

  async function send(text: string) {
    const content = text.trim(); if (!content || busy) return;
    const next: Msg[] = [...msgs, { role: 'user', content }];
    setMsgs([...next, { role: 'assistant', content: '' }]); setInput(''); setBusy(true);
    track('tutor', task || undefined, { mode, depth });
    try {
      const r = await fetch('/api/tutor/', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ messages: next.slice(-12).map(({ role, content: c }) => ({ role, content: c })), mode, depth, lang, task: task || undefined, weak }) });
      if (!r.ok || !r.body) { const e = await r.json().catch(() => ({ error: `HTTP ${r.status}` })); throw new Error(e.error || `HTTP ${r.status}`); }
      const sources = (r.headers.get('X-Tutor-Sources') || '').split(',').filter(Boolean).map((s) => { const [id, link] = decodeURIComponent(s).split('|'); return { id, link }; });
      const offline = r.headers.get('X-Tutor-Mode') === 'offline' ? r.headers.get('X-Tutor-Reason') || 'nokey' : undefined;
      const reader = r.body.getReader(); const dec = new TextDecoder(); let acc = '';
      for (;;) { const { done, value } = await reader.read(); if (done) break; acc += dec.decode(value, { stream: true }); setMsgs([...next, { role: 'assistant', content: acc, sources, offline }]); }
    } catch (e) {
      setMsgs([...next, { role: 'assistant', content: `⚠️ ${e instanceof Error ? e.message : 'Request failed'}` }]);
    } finally { setBusy(false); }
  }

  return (
    <div className="grid" style={{ gridTemplateColumns: 'minmax(0,1fr) minmax(240px,300px)', gap: 16, alignItems: 'start' }}>
      <div className="card col" style={{ gap: 14, minHeight: '65vh' }}>
        <div className="chat" style={{ flex: 1 }} aria-live="polite">
          {!msgs.length && (
            <div className="col" style={{ gap: 10 }}>
              <p className="muted"><T v={{ en: 'Ask anything about the Databricks GenAI Engineer Associate exam. In Socratic mode I will guide you to the answer with questions instead of telling you straight away.', zh: '可以就 Databricks 生成式 AI 工程师助理级考试提出任何问题。在苏格拉底模式下，我会用提问引导你找到答案，而不是直接告诉你。' }} /></p>
              <div className="grid g2">{STARTERS.map((s, i) => <button key={i} className="tile small" onClick={() => send(pick(s, L))}><T v={s} /></button>)}</div>
            </div>
          )}
          {msgs.map((m, i) => (
            <div key={i} className={`msg ${m.role === 'user' ? 'user' : 'bot'}`} style={{ whiteSpace: m.role === 'user' ? 'pre-wrap' : 'normal' }}>
              {m.role === 'user' ? m.content : m.content ? <Rich text={m.content} /> : <span className="muted">…</span>}
              {m.offline && <div className="tiny warn" style={{ marginTop: 6 }}><T v={m.offline === 'signin' ? { en: 'Sign in with GitHub to use the AI tutor; showing course material instead.', zh: '登录 GitHub 后可使用 AI 导师；当前显示课程资料。' } : { en: 'AI tutor not configured on this deployment (no API key); showing course material instead.', zh: '此部署未配置 AI 导师（无 API 密钥）；当前显示课程资料。' }} /></div>}
              {!!m.sources?.length && <div className="row tiny" style={{ marginTop: 8 }}>{m.sources.slice(0, 5).map((s) => <Link key={s.id} className="chip" href={s.link}>{s.id}</Link>)}</div>}
            </div>
          ))}
          <div ref={endRef} />
        </div>
        <form className="row" onSubmit={(e) => { e.preventDefault(); send(input); }} style={{ alignItems: 'flex-end' }}>
          <textarea value={input} onChange={(e) => setInput(e.target.value)} rows={2} maxLength={3000} placeholder={L === 'zh' ? '输入你的问题，或粘贴一道题…' : 'Type a question, or paste a scenario…'} aria-label="Message"
            onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(input); } }} style={{ flex: 1, minWidth: 200, resize: 'vertical' }} />
          <button className="btn primary" disabled={busy || !input.trim()}>{busy ? '…' : '➤'}</button>
        </form>
      </div>
      <aside className="stack">
        <div className="card col" style={{ gap: 10 }}>
          <b className="small"><T v={{ en: 'Teaching style', zh: '教学方式' }} /></b>
          <div className="row">{MODES.map((m) => <button key={m.id} className={`chip ${mode === m.id ? 'on' : ''}`} onClick={() => setMode(m.id)}>{m.icon} <T v={m.label} /></button>)}</div>
          <b className="small"><T v={{ en: 'Depth', zh: '深度' }} /></b>
          <div className="row">{DEPTHS.map((d) => <button key={d.id} className={`chip ${depth === d.id ? 'on' : ''}`} onClick={() => setDepth(d.id)}><T v={d.label} /></button>)}</div>
          <b className="small"><T v={{ en: 'Focus task', zh: '聚焦任务' }} /></b>
          <select value={task} onChange={(e) => setTask(e.target.value)} aria-label="Focus task">
            <option value="">{L === 'zh' ? '任意' : 'Any'}</option>
            {outline.flatMap((d) => d.tasks).map((t) => <option key={t.id} value={t.id}>{t.id} · {pick(t.title, L).slice(0, 60)}</option>)}
          </select>
          {msgs.length > 0 && <button className="btn sm ghost" onClick={() => setMsgs([])}>🧹 <T v={{ en: 'New conversation', zh: '新对话' }} /></button>}
        </div>
        <div className="card col" style={{ gap: 8 }}>
          <b className="small">🎯 <T v={{ en: 'Personalized remediation', zh: '个性化补强' }} /></b>
          {weak.length ? <>
            <span className="tiny muted"><T v={{ en: 'Your weakest tasks from practice. The tutor uses these as context.', zh: '根据练习数据得出的薄弱任务，导师会结合这些内容作答。' }} /></span>
            {weak.map((t) => <button key={t} className="tile small" onClick={() => { setTask(t); setMode('socratic'); send(L === 'zh' ? `我在任务 ${t} 上经常出错。请用引导式提问帮我找出概念漏洞。` : `I keep missing questions on task ${t}. Help me find the gap in my understanding with guiding questions.`); }}><b>{t}</b> <span className="muted">{Math.round(tm[t].raw * 100)}%</span></button>)}
          </> : <span className="tiny dim"><T v={{ en: 'Answer a few practice questions and your weak areas will appear here.', zh: '完成一些练习题后，你的薄弱领域会显示在这里。' }} /></span>}
        </div>
        <p className="tiny dim"><T v={{ en: 'Answers are grounded in this course’s lessons and cite them. AI can make mistakes: verify feature limits in the Databricks documentation.', zh: '回答基于本课程内容并标注出处。AI 可能出错：请在 Databricks 文档中核实功能限制。' }} /></p>
      </aside>
    </div>
  );
}
