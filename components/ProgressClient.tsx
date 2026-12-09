'use client';
// Progress & profile: account (CCDV-P GitHub OAuth), readiness, mastery by domain/task, trends, activity, badges, settings.
import Link from 'next/link';
import { useEffect, useState } from 'react';
import type { Outline } from '@/lib/content';
import { useGame, levelOf, LEVELS, today } from '@/lib/store';
import { useHydrated } from '@/lib/useHydrated';
import { T, pick, useLang } from '@/lib/i18n';
import { WORLDS } from '@/lib/worlds';
import { BADGES } from '@/lib/badges';
import { masteryBy, readiness, type QMeta } from '@/lib/analytics';
import { getMe, onStatus, type Me, type SyncStatus } from '@/lib/sync';
import { Bar, Ring } from './ui';

const AUTH_MSG: Record<string, { en: string; zh: string }> = {
  ok: { en: 'Signed in. Your progress now syncs to your account.', zh: '已登录，学习进度将同步到你的账户。' },
  out: { en: 'Signed out. Progress stays in this browser.', zh: '已退出，进度保留在此浏览器中。' },
  'not-configured': { en: 'GitHub sign-in is not configured on this deployment yet.', zh: '此部署尚未配置 GitHub 登录。' },
  denied: { en: 'This GitHub account is not on the allow-list.', zh: '该 GitHub 账户不在允许名单中。' },
};

function Account() {
  const [me, setMe] = useState<Me | null>(null); const [st, setSt] = useState<SyncStatus>('idle'); const [msg, setMsg] = useState<string | null>(null);
  useEffect(() => { getMe().then(setMe); const off = onStatus(setSt); setMsg(new URL(location.href).searchParams.get('auth')); return off; }, []);
  const m = msg ? AUTH_MSG[msg] ?? { en: `Sign-in did not complete (${msg}).`, zh: `登录未完成（${msg}）。` } : null;
  return (
    <div className="card col" style={{ gap: 10 }}>
      <h3 style={{ margin: 0 }}>👤 <T v={{ en: 'Account & sync', zh: '账户与同步' }} /></h3>
      {m && <div className={`chip ${msg === 'ok' || msg === 'out' ? 'ok' : 'warn'}`} style={{ whiteSpace: 'normal' }}><T v={m} /></div>}
      {me?.user ? <>
        <div className="row">{/* eslint-disable-next-line @next/next/no-img-element */}<img src={me.user.avatar} alt="" width={40} height={40} style={{ borderRadius: 999 }} /><div><b>@{me.user.login}</b><div className="tiny muted"><T v={{ en: 'Signed in with GitHub', zh: '已通过 GitHub 登录' }} /> · {st}</div></div></div>
        <a className="btn sm" href="/api/auth/logout/"><T v={{ en: 'Sign out', zh: '退出登录' }} /></a>
      </> : <>
        <p className="small muted" style={{ margin: 0 }}><T v={{ en: 'Progress is saved in this browser. Sign in with GitHub to keep it on your account across devices.', zh: '进度保存在当前浏览器。使用 GitHub 登录即可在多设备间同步。' }} /></p>
        {me?.configured === false ? <span className="tiny dim"><T v={{ en: 'Sign-in is not configured on this deployment.', zh: '此部署未配置登录。' }} /></span> : <a className="btn primary sm" href="/api/auth/login/">🐙 <T v={{ en: 'Sign in with GitHub', zh: '使用 GitHub 登录' }} /></a>}
      </>}
    </div>
  );
}

function Trend({ points }: { points: number[] }) {
  if (points.length < 2) return <p className="tiny dim"><T v={{ en: 'Take two or more exams to see a trend.', zh: '完成两次以上考试后显示趋势。' }} /></p>;
  const W = 600, H = 140, p = 18; const x = (i: number) => p + (i * (W - 2 * p)) / (points.length - 1); const y = (v: number) => H - p - v * (H - 2 * p);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto' }} role="img" aria-label="Exam score trend">
      {[0.5, 0.75].map((g) => <line key={g} x1={p} x2={W - p} y1={y(g)} y2={y(g)} stroke="var(--border)" strokeDasharray="4 6" />)}
      <polyline fill="none" stroke="var(--accent)" strokeWidth={2.5} points={points.map((v, i) => `${x(i)},${y(v)}`).join(' ')} />
      {points.map((v, i) => <circle key={i} cx={x(i)} cy={y(v)} r={4} fill="var(--accent)"><title>{Math.round(v * 100)}%</title></circle>)}
    </svg>
  );
}

export default function ProgressClient({ outline, index }: { outline: Outline; index: QMeta[] }) {
  const lang = useLang(); const L = lang === 'zh' ? 'zh' : 'en';
  const h = useHydrated(); const s = useGame();
  const items = h ? s.items : {}; const exams = h ? s.exams : [];
  const rd = readiness(index, items, exams); const dm = masteryBy(index, items, 'domain'); const tm = masteryBy(index, items, 'task');
  const lv = levelOf(h ? s.xp : 0);
  const days: { date: string; v: number }[] = [];
  for (let i = 111; i >= 0; i--) { const d = new Date(); d.setDate(d.getDate() - i); const k = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; const r = k === today() ? s.day : s.history[k]; days.push({ date: k, v: h && r ? r.answered + r.cards + r.sections * 2 : 0 }); }
  const daysLeft = h && s.examDate ? Math.ceil((Date.parse(s.examDate) - Date.now()) / 86400000) : null;
  const totalSec = h ? Object.values(s.history).reduce((a, d) => a + d.seconds, 0) + s.day.seconds : 0;
  const exportData = () => { const b = new Blob([localStorage.getItem('dbgenai-quest') ?? '{}'], { type: 'application/json' }); const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = `dbg-c01-progress-${today()}.json`; a.click(); };
  const importData = (f: File) => f.text().then((t) => { JSON.parse(t); localStorage.setItem('dbgenai-quest', t); location.reload(); }).catch(() => alert('Invalid file'));
  return (
    <div className="stack">
      <div className="grid" style={{ gridTemplateColumns: 'minmax(0,1.4fr) minmax(0,1fr)', gap: 16 }}>
        <div className="card pad-lg row" style={{ gap: 24, alignItems: 'center' }}>
          <Ring value={rd.score ?? 0} size={150} stroke={12} color={rd.score != null && rd.score >= 0.8 ? 'var(--ok)' : 'var(--brand)'}>
            <b style={{ fontSize: '1.9rem' }}>{rd.score == null ? '—' : `${Math.round(rd.score * 100)}`}</b><span className="tiny muted"><T v={{ en: 'readiness', zh: '备考就绪度' }} /></span>
          </Ring>
          <div className="col" style={{ gap: 6, flex: 1, minWidth: 220 }}>
            <h3 style={{ margin: 0 }}><T v={rd.label} /></h3>
            <span className="small muted"><T v={{ en: `Practice estimate ${Math.round(rd.practice * 100)}% · ${rd.mock == null ? 'no full mock yet' : `recent full mocks ${Math.round(rd.mock * 100)}%`} · ${rd.answered} answered · confidence ${rd.confidence}`, zh: `练习估计 ${Math.round(rd.practice * 100)}% · ${rd.mock == null ? '尚无完整模拟考' : `近期模拟考 ${Math.round(rd.mock * 100)}%`} · 已答 ${rd.answered} 题 · 置信度 ${rd.confidence}` }} /></span>
            <p className="tiny dim" style={{ margin: 0 }}><T v={{ en: 'A study indicator built from your practice accuracy, weighted by the official domain weights. It is not a Databricks exam score and cannot guarantee a result.', zh: '基于练习正确率并按官方领域权重加权的学习指标。它不是 Databricks 考试分数，也无法保证考试结果。' }} /></p>
          </div>
        </div>
        <Account />
      </div>

      <div className="grid g4">
        <div className="card"><div className="stat"><b>Lv {lv.level}</b><span>{pick({ en: lv.en, zh: lv.zh }, L)}</span></div><Bar value={lv.pct} /></div>
        <div className="card"><div className="stat"><b>🔥 {h ? s.streak : 0}</b><span><T v={{ en: `day streak · best ${h ? s.best : 0} · ❄️ ${h ? s.freezes : 0}`, zh: `连续天数 · 最佳 ${h ? s.best : 0} · ❄️ ${h ? s.freezes : 0}` }} /></span></div></div>
        <div className="card"><div className="stat"><b>{Math.round(totalSec / 360) / 10}h</b><span><T v={{ en: 'active study time', zh: '有效学习时长' }} /></span></div></div>
        <div className="card"><div className="stat"><b>{daysLeft == null ? '—' : daysLeft}</b><span><T v={{ en: 'days to exam', zh: '距考试天数' }} /></span></div><input type="date" value={h ? s.examDate : ''} onChange={(e) => s.set({ examDate: e.target.value })} aria-label="Exam date" style={{ marginTop: 6 }} /></div>
      </div>

      <div className="card">
        <h3><T v={{ en: 'Mastery by domain and task', zh: '按领域与任务的掌握度' }} /></h3>
        <div className="col" style={{ gap: 16 }}>
          {outline.map((d) => { const w = WORLDS[d.id as keyof typeof WORLDS]; const m = dm[d.id]; return (
            <div key={d.id} className="col" style={{ gap: 6 }}>
              <div className="row between"><Link href={`/world/${d.id}/`}><b style={{ color: w.color }}>{w.icon} {d.id} · <T v={d.title} /></b></Link><span className="small muted">{d.weight}% · {m?.n ? `${Math.round(m.raw * 100)}% (${m.n})` : '—'}</span></div>
              <Bar value={m?.raw ?? 0} color={w.color} />
              <div className="grid g4" style={{ gap: 6 }}>{d.tasks.map((t) => { const x = tm[t.id]; return (
                <Link key={t.id} href={`/practice/?task=${t.id}`} className="tile small" title={pick(t.title, L)}>
                  <span><b>{t.id}</b> <span className="muted">{x?.n ? `${Math.round(x.raw * 100)}%` : '—'}</span></span>
                  <Bar value={x?.raw ?? 0} color={x?.n ? (x.raw >= 0.75 ? 'var(--ok)' : x.raw >= 0.5 ? 'var(--warn)' : 'var(--bad)') : 'var(--border)'} />
                  <span className="tiny dim">{x ? `${x.n}/${x.bank} seen` : ''}</span>
                </Link>); })}</div>
            </div>); })}
        </div>
      </div>

      <div className="grid g2">
        <div className="card"><h3><T v={{ en: 'Exam score trend', zh: '考试成绩趋势' }} /></h3><Trend points={exams.map((e) => e.pct)} />
          <div className="col" style={{ gap: 4, marginTop: 8 }}>{[...exams].reverse().slice(0, 6).map((e) => <div key={e.id} className="row between small"><span>{e.title}</span><span className="muted">{new Date(e.at).toLocaleDateString()} · {Math.round(e.pct * 100)}%</span></div>)}</div>
          <Link className="btn sm" href="/exam/" style={{ marginTop: 10 }}>🧪 <T v={{ en: 'Exam simulator', zh: '模拟考试' }} /></Link>
        </div>
        <div className="card"><h3><T v={{ en: 'Activity (last 16 weeks)', zh: '学习活动（近 16 周）' }} /></h3>
          <div className="heat">{days.map((d) => <i key={d.date} title={`${d.date}: ${d.v}`} style={d.v ? { background: `color-mix(in srgb, var(--ok) ${Math.min(100, 25 + d.v * 3)}%, transparent)` } : undefined} />)}</div>
          <p className="tiny dim"><T v={{ en: 'Each square is a day: questions + cards + 2× sections read.', zh: '每格代表一天：答题数 + 卡片数 + 2× 阅读小节数。' }} /></p>
        </div>
      </div>

      <div className="card" id="badges">
        <h3>🏅 <T v={{ en: `Badges · ${h ? Object.keys(s.badges).length : 0}/${BADGES.length}`, zh: `徽章 · ${h ? Object.keys(s.badges).length : 0}/${BADGES.length}` }} /></h3>
        <div className="grid g4">{BADGES.map((b) => { const got = h && s.badges[b.id]; return (
          <div key={b.id} className="tile" style={{ opacity: got ? 1 : 0.45 }}><span style={{ fontSize: '1.6rem', filter: got ? undefined : 'grayscale(1)' }}>{b.icon}</span><b className="small"><T v={b.name} /></b><span className="tiny muted"><T v={b.desc} /></span></div>); })}</div>
      </div>

      <div className="card">
        <h3>🪜 <T v={{ en: 'Levels', zh: '等级' }} /></h3>
        <div className="row">{LEVELS.map((l, i) => <span key={l.en} className={`chip ${i === lv.i ? 'on' : ''}`}>{i + 1}. {pick({ en: l.en, zh: l.zh }, L)} · {l.xp}</span>)}</div>
      </div>

      <div className="card col" style={{ gap: 10 }}>
        <h3 style={{ margin: 0 }}>⚙️ <T v={{ en: 'Settings & data', zh: '设置与数据' }} /></h3>
        <label className="row small"><input type="checkbox" checked={h ? s.sfx : true} onChange={(e) => s.set({ sfx: e.target.checked })} /> <T v={{ en: 'Sound effects', zh: '音效' }} /></label>
        <div className="row">
          <button className="btn sm" onClick={exportData}>⬇ <T v={{ en: 'Export progress (JSON)', zh: '导出进度（JSON）' }} /></button>
          <label className="btn sm">⬆ <T v={{ en: 'Import', zh: '导入' }} /><input type="file" accept="application/json" hidden onChange={(e) => e.target.files?.[0] && importData(e.target.files[0])} /></label>
          <button className="btn sm danger" onClick={() => { if (confirm('Reset all progress in this browser? 确定重置本浏览器中的全部进度？')) s.reset(); }}>🗑 <T v={{ en: 'Reset progress', zh: '重置进度' }} /></button>
        </div>
      </div>
    </div>
  );
}
