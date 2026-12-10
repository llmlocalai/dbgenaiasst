'use client';
// App chrome: top navigation bar with dropdown menus, HUD (level, XP, streak, language, theme, account),
// a slide-down menu on tablets and phones, a mobile tab bar, and toasts.
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { useGame, levelOf } from '@/lib/store';
import { useHydrated } from '@/lib/useHydrated';
import { T, UI, useLang } from '@/lib/i18n';
import { getMe, type Me } from '@/lib/sync';
import type { Bi } from '@/lib/types';
import StudyTimer from './StudyTimer';

type NavItem = { href: string; ico: string; label: Bi; desc: Bi };
type NavGroup = { group: Bi; ico: string; items: NavItem[] };
const NAV: NavGroup[] = [
  { group: { en: 'Journey', zh: '学习旅程' }, ico: '🧭', items: [
    { href: '/', ico: '🏠', label: UI.home, desc: { en: 'Dashboard and daily quests', zh: '总览与每日任务' } },
    { href: '/roadmap/', ico: '🗺️', label: UI.roadmap, desc: { en: 'Study plan by domain', zh: '按领域的学习计划' } },
    { href: '/progress/', ico: '📈', label: UI.progress, desc: { en: 'Readiness, badges, account', zh: '备考度、徽章与账户' } },
  ] },
  { group: { en: 'Study', zh: '学习' }, ico: '📚', items: [
    { href: '/101/', ico: '🧱', label: { en: 'Databricks 101', zh: 'Databricks 入门 101' }, desc: { en: 'Every sidebar feature explained', zh: '逐项讲解侧边栏全部功能' } },
    { href: '/labs/', ico: '🛠️', label: { en: 'Hands-on labs', zh: '动手实验室' }, desc: { en: '16 worked labs from the Academy notebooks', zh: '16 个源自 Academy 笔记本的完整实验' } },
    { href: '/course/', ico: '📚', label: { en: 'Course originals', zh: '课程原文' }, desc: { en: 'Your Academy notebooks, EN/中文 (private)', zh: '你的 Academy 笔记本，中英对照（私有）' } },
    { href: '/learn/', ico: '📘', label: UI.learn, desc: { en: '18 bilingual lessons', zh: '18 节双语课程' } },
    { href: '/listen/', ico: '🎧', label: UI.listen, desc: { en: 'Audio lessons and MP3 downloads', zh: '音频课程与 MP3 下载' } },
    { href: '/map/', ico: '🕸️', label: UI.map, desc: { en: 'Knowledge map', zh: '知识图谱' } },
    { href: '/tutor/', ico: '🤖', label: UI.tutor, desc: { en: 'Ask the AI tutor', zh: '向 AI 导师提问' } },
  ] },
  { group: { en: 'Train', zh: '训练' }, ico: '🎯', items: [
    { href: '/practice/', ico: '🎯', label: UI.practice, desc: { en: 'Smart practice sessions', zh: '智能练习' } },
    { href: '/exam/', ico: '⏱️', label: UI.exam, desc: { en: 'Timed mock exams', zh: '限时模拟考试' } },
    { href: '/flashcards/', ico: '🃏', label: UI.cards, desc: { en: 'Spaced-repetition cards', zh: '间隔重复卡片' } },
    { href: '/arcade/', ico: '🕹️', label: UI.games, desc: { en: 'Service Sprint, Concept Match', zh: '服务冲刺、概念配对' } },
  ] },
  { group: { en: 'Reference', zh: '参考' }, ico: '📖', items: [
    { href: '/services/', ico: '☁️', label: UI.services, desc: { en: 'Databricks features', zh: 'Databricks 功能' } },
    { href: '/glossary/', ico: '📖', label: UI.glossary, desc: { en: '117 terms', zh: '117 个术语' } },
    { href: '/blueprint/', ico: '🧾', label: UI.blueprint, desc: { en: 'Official exam blueprint', zh: '官方考试大纲' } },
    { href: '/academy/', ico: '🎓', label: { en: 'Academy courses', zh: 'Academy 课程' }, desc: { en: 'Each course lesson ↔ our sections', zh: '课程每一节 ↔ 本应用章节' } },
    { href: '/sources/', ico: '🔗', label: UI.sources, desc: { en: 'Cited Databricks documentation', zh: '引用的 Databricks 文档' } },
  ] },
];
const MOBILE: { href: string; ico: string; label: Bi }[] = [
  { href: '/', ico: '🏠', label: UI.home }, { href: '/learn/', ico: '📘', label: UI.learn }, { href: '/practice/', ico: '🎯', label: UI.practice },
  { href: '/exam/', ico: '⏱️', label: { en: 'Exam', zh: '考试' } }, { href: '/progress/', ico: '📈', label: UI.progress },
];
const isActive = (path: string, href: string) => (href === '/' ? path === '/' : path.startsWith(href.replace(/\/$/, '')));

export default function Shell({ children }: { children: React.ReactNode }) {
  const path = usePathname() || '/';
  const [drawer, setDrawer] = useState(false);
  useEffect(() => setDrawer(false), [path]);
  return (
    <div className="app">
      <a className="sr-only" href="#main">Skip to content</a>
      <TopBar path={path} drawer={drawer} onMenu={() => setDrawer((o) => !o)} />
      {drawer && (
        <>
          <div className="scrim" onClick={() => setDrawer(false)} />
          <nav className="drawer" aria-label="Main navigation">
            {NAV.map((g) => (
              <div key={g.group.en} className="drawer-group">
                <div className="nav-group"><span aria-hidden>{g.ico}</span> <T v={g.group} /></div>
                <div className="drawer-items">
                  {g.items.map((it) => <NavLinkItem key={it.href} it={it} path={path} />)}
                </div>
              </div>
            ))}
          </nav>
        </>
      )}
      <main className="content" id="main">{children}</main>
      <footer className="foot tiny dim">Independent study aid. Not affiliated with or endorsed by Databricks. Practice items are original. · 独立学习工具，与 Databricks 无关联。</footer>
      <nav className="bottomnav" aria-label="Quick navigation">
        {MOBILE.map((it) => (
          <Link key={it.href} href={it.href} className={isActive(path, it.href) ? 'active' : ''}><span className="ico" aria-hidden>{it.ico}</span><T v={it.label} /></Link>
        ))}
      </nav>
      <Toasts />
      <ThemeApplier />
      <StudyTimer />
    </div>
  );
}

function NavLinkItem({ it, path, onPick }: { it: NavItem; path: string; onPick?: () => void }) {
  const on = isActive(path, it.href);
  return (
    <Link href={it.href} className={`menu-item ${on ? 'active' : ''}`} aria-current={on ? 'page' : undefined} onClick={onPick} role="menuitem">
      <span className="ico" aria-hidden>{it.ico}</span>
      <span className="menu-text"><b><T v={it.label} /></b><small><T v={it.desc} /></small></span>
    </Link>
  );
}

function NavMenus({ path }: { path: string }) {
  const [open, setOpen] = useState<number | null>(null);
  const ref = useRef<HTMLDivElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => setOpen(null), [path]);
  useEffect(() => {
    const onDown = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(null); };
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(null); };
    document.addEventListener('mousedown', onDown); document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('mousedown', onDown); document.removeEventListener('keydown', onKey); };
  }, []);
  const hover = (i: number | null) => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setOpen(i), i === null ? 160 : 60);
  };
  return (
    <div className="topnav" ref={ref} role="menubar" aria-label="Main navigation">
      {NAV.map((g, i) => {
        const active = g.items.some((it) => isActive(path, it.href));
        return (
          <div key={g.group.en} className={`dd ${open === i ? 'open' : ''}`} onMouseEnter={() => hover(i)} onMouseLeave={() => hover(null)}>
            <button className={`dd-btn ${active ? 'active' : ''}`} aria-haspopup="menu" aria-expanded={open === i}
              onClick={() => setOpen(open === i ? null : i)}
              onKeyDown={(e) => { if (e.key === 'ArrowDown') { e.preventDefault(); setOpen(i); setTimeout(() => ref.current?.querySelector<HTMLElement>('.dd.open .menu-item')?.focus(), 0); } }}>
              <T v={g.group} /><span className="caret" aria-hidden>▾</span>
            </button>
            {open === i && (
              <div className="dd-menu" role="menu"
                onKeyDown={(e) => {
                  const items = Array.from(e.currentTarget.querySelectorAll<HTMLElement>('.menu-item'));
                  const k = items.indexOf(document.activeElement as HTMLElement);
                  if (e.key === 'ArrowDown') { e.preventDefault(); items[(k + 1) % items.length]?.focus(); }
                  if (e.key === 'ArrowUp') { e.preventDefault(); items[(k - 1 + items.length) % items.length]?.focus(); }
                }}>
                {g.items.map((it) => <NavLinkItem key={it.href} it={it} path={path} onPick={() => setOpen(null)} />)}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

function TopBar({ path, drawer, onMenu }: { path: string; drawer: boolean; onMenu: () => void }) {
  const h = useHydrated();
  const { xp, streak, lang, theme, set, touchDay } = useGame();
  const [me, setMe] = useState<Me | null>(null);
  useEffect(() => { touchDay(); getMe().then(setMe); }, [touchDay]);
  const lv = levelOf(h ? xp : 0);
  const L = useLang();
  return (
    <header className="topbar">
      <button className="btn ghost sm menu-toggle" onClick={onMenu} aria-label={drawer ? 'Close menu' : 'Open menu'} aria-expanded={drawer}>{drawer ? '✕' : '☰'}</button>
      <Link href="/" className="brand" aria-label="DB GenAI Quest home">
        <img src="/logo.svg" alt="" width={32} height={32} className="brand-logo" />
        <span className="brand-name">DB GenAI Quest<small>Databricks GenAI Engineer · Associate</small></span>
      </Link>
      <NavMenus path={path} />
      <div className="spacer" />
      <div className="lvl" title={`${lv.en} · ${lv.zh}`}>
        <span className="pill"><b>Lv {lv.level}</b><span className="hide-md">{L === 'zh' ? lv.zh : lv.en}</span></span>
        <span className="lvl-bar hide-md" aria-label="Level progress"><i style={{ width: `${Math.round(lv.pct * 100)}%` }} /></span>
      </div>
      <span className="pill xp">✦ {h ? xp.toLocaleString() : 0}<span className="hide-sm">&nbsp;XP</span></span>
      <span className="pill streak" title="Daily streak · 连续学习天数">🔥 {h ? streak : 0}</span>
      <div className="seg" role="group" aria-label="Language">
        {(['en', 'zh', 'both'] as const).map((k) => (
          <button key={k} className={h && lang === k ? 'on' : ''} onClick={() => set({ lang: k })} aria-pressed={h && lang === k}>{k === 'en' ? 'EN' : k === 'zh' ? '中文' : 'EN+中'}</button>
        ))}
      </div>
      <button className="btn ghost sm" onClick={() => set({ theme: theme === 'dark' ? 'light' : 'dark' })} aria-label="Toggle theme" title="Theme · 主题">{h && theme === 'light' ? '🌙' : '☀️'}</button>
      {me?.user ? (
        <Link href="/progress/" title={`Signed in as ${me.user.login}`}><img className="avatar" src={me.user.avatar} alt={me.user.login} /></Link>
      ) : me?.configured ? (
        <a className="btn sm hide-sm" href="/api/auth/login/">GitHub</a>
      ) : null}
    </header>
  );
}

function ThemeApplier() {
  const theme = useGame((s) => s.theme);
  const h = useHydrated();
  useEffect(() => { if (h) document.documentElement.dataset.theme = theme; }, [theme, h]);
  const lang = useGame((s) => s.lang);
  useEffect(() => { if (h) document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en'; }, [lang, h]);
  return null;
}

function Toasts() {
  const { toasts, dismissToast } = useGame();
  useEffect(() => {
    if (!toasts.length) return;
    const t = setTimeout(() => dismissToast(toasts[0].id), 3200);
    return () => clearTimeout(t);
  }, [toasts, dismissToast]);
  return (
    <div className="toasts" role="status" aria-live="polite">
      {toasts.map((t) => <div key={t.id} className={`toast ${t.kind}`} onClick={() => dismissToast(t.id)}>{t.text}</div>)}
    </div>
  );
}
