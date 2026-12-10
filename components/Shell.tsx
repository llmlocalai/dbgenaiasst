'use client';
// App chrome: top bar (brand, four dropdown menus, one compact progress chip, language, theme, account),
// breadcrumbs, a slide-down menu on tablets and phones, a phone tab bar, and toasts.
// The top bar measures itself and steps down to a more compact layout whenever its contents would not fit,
// so it never overflows at any window width, zoom level or language.
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useGame, levelOf } from '@/lib/store';
import { useHydrated } from '@/lib/useHydrated';
import { T, UI, useLang } from '@/lib/i18n';
import { getMe, type Me } from '@/lib/sync';
import type { Bi } from '@/lib/types';
import StudyTimer from './StudyTimer';

type NavItem = { href: string; ico: string; label: Bi; desc: Bi };
type NavGroup = { group: Bi; ico: string; items: NavItem[] };
// Four groups that follow the learner's path: where you are, what to learn (in order), how to train, what to look up.
export const NAV: NavGroup[] = [
  { group: { en: 'Start', zh: '开始' }, ico: '🧭', items: [
    { href: '/', ico: '🏠', label: UI.home, desc: { en: 'Dashboard, learning path and daily quests', zh: '总览、学习路径与每日任务' } },
    { href: '/roadmap/', ico: '🗺️', label: UI.roadmap, desc: { en: 'Study plan by exam domain', zh: '按考试领域的学习计划' } },
    { href: '/progress/', ico: '📈', label: UI.progress, desc: { en: 'Readiness, badges, account', zh: '备考度、徽章与账户' } },
  ] },
  { group: { en: 'Learn', zh: '学习' }, ico: '📚', items: [
    { href: '/101/', ico: '🧱', label: { en: 'Databricks 101', zh: 'Databricks 入门 101' }, desc: { en: 'Step 1 · every workspace feature explained', zh: '第 1 步 · 逐项讲解工作区全部功能' } },
    { href: '/learn/', ico: '📘', label: { en: 'Exam lessons', zh: '考试课程' }, desc: { en: 'Step 2 · 18 bilingual lessons, one per exam task', zh: '第 2 步 · 18 节双语课程，每个考试任务一节' } },
    { href: '/labs/', ico: '🛠️', label: { en: 'Hands-on labs', zh: '动手实验室' }, desc: { en: 'Step 3 · 16 worked labs from the Academy notebooks', zh: '第 3 步 · 16 个源自 Academy 笔记本的完整实验' } },
    { href: '/listen/', ico: '🎧', label: UI.listen, desc: { en: 'Audio lessons and MP3 downloads', zh: '音频课程与 MP3 下载' } },
    { href: '/tutor/', ico: '🤖', label: UI.tutor, desc: { en: 'Ask the AI tutor', zh: '向 AI 导师提问' } },
  ] },
  { group: { en: 'Train', zh: '训练' }, ico: '🎯', items: [
    { href: '/practice/', ico: '🎯', label: UI.practice, desc: { en: 'Step 4 · smart practice sessions', zh: '第 4 步 · 智能练习' } },
    { href: '/exam/', ico: '⏱️', label: UI.exam, desc: { en: 'Timed mock exams', zh: '限时模拟考试' } },
    { href: '/flashcards/', ico: '🃏', label: UI.cards, desc: { en: 'Spaced-repetition cards', zh: '间隔重复卡片' } },
    { href: '/arcade/', ico: '🕹️', label: UI.games, desc: { en: 'Service Sprint, Concept Match', zh: '服务冲刺、概念配对' } },
  ] },
  { group: { en: 'Reference', zh: '参考' }, ico: '📖', items: [
    { href: '/services/', ico: '☁️', label: UI.services, desc: { en: 'Databricks features', zh: 'Databricks 功能' } },
    { href: '/glossary/', ico: '📖', label: UI.glossary, desc: { en: '117 terms', zh: '117 个术语' } },
    { href: '/map/', ico: '🕸️', label: UI.map, desc: { en: 'How tasks, skills and services connect', zh: '任务、技能与服务之间的关系' } },
    { href: '/blueprint/', ico: '🧾', label: UI.blueprint, desc: { en: 'Official exam blueprint', zh: '官方考试大纲' } },
    { href: '/academy/', ico: '🎓', label: { en: 'Academy courses', zh: 'Academy 课程' }, desc: { en: 'Each course lesson ↔ our sections', zh: '课程每一节 ↔ 本应用章节' } },
    { href: '/course/', ico: '🔒', label: { en: 'Course originals', zh: '课程原文' }, desc: { en: 'Original Academy notebooks, EN/中文 (sign-in)', zh: 'Academy 原始笔记本，中英对照（需登录）' } },
    { href: '/sources/', ico: '🔗', label: UI.sources, desc: { en: 'Cited Databricks documentation', zh: '引用的 Databricks 文档' } },
  ] },
];
const isActive = (path: string, href: string) => (href === '/' ? path === '/' : path === href.replace(/\/$/, '') || path.startsWith(href));
// Routes that belong to a section without being a menu item (for breadcrumbs and the active menu).
const ALIAS: { prefix: string; href: string }[] = [{ prefix: '/world/', href: '/roadmap/' }];
function sectionOf(path: string): { group: NavGroup; item: NavItem } | null {
  const p = ALIAS.find((a) => path.startsWith(a.prefix))?.href ?? path;
  for (const g of NAV) for (const it of g.items) if (it.href !== '/' && isActive(p, it.href)) return { group: g, item: it };
  return null;
}
const MOBILE: { href: string; ico: string; label: Bi }[] = [
  { href: '/', ico: '🏠', label: UI.home }, { href: '/learn/', ico: '📘', label: { en: 'Lessons', zh: '课程' } },
  { href: '/labs/', ico: '🛠️', label: { en: 'Labs', zh: '实验' } }, { href: '/practice/', ico: '🎯', label: UI.practice },
];

export default function Shell({ children }: { children: React.ReactNode }) {
  const path = usePathname() || '/';
  const [drawer, setDrawer] = useState(false);
  useEffect(() => setDrawer(false), [path]);
  useEffect(() => {
    if (!drawer) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setDrawer(false); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [drawer]);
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
      <main className="content" id="main">
        <Crumbs path={path} />
        {children}
      </main>
      <footer className="foot">
        <nav className="sitemap" aria-label="Site map">
          {NAV.map((g) => (
            <div key={g.group.en}>
              <div className="nav-group"><span aria-hidden>{g.ico}</span> <T v={g.group} /></div>
              <ul>{g.items.map((it) => <li key={it.href}><Link href={it.href}>{it.ico} <T v={it.label} /></Link></li>)}</ul>
            </div>
          ))}
        </nav>
        <p className="tiny dim">Independent study aid. Not affiliated with or endorsed by Databricks. Practice items are original. · 独立学习工具，与 Databricks 无关联。练习题均为原创。</p>
      </footer>
      <nav className="bottomnav" aria-label="Quick navigation">
        {MOBILE.map((it) => (
          <Link key={it.href} href={it.href} className={isActive(path, it.href) ? 'active' : ''}><span className="ico" aria-hidden>{it.ico}</span><T v={it.label} /></Link>
        ))}
        <button type="button" className={drawer ? 'active' : ''} onClick={() => setDrawer((o) => !o)} aria-expanded={drawer}><span className="ico" aria-hidden>{drawer ? '✕' : '☰'}</span><T v={{ en: 'Menu', zh: '菜单' }} /></button>
      </nav>
      <Toasts />
      <ThemeApplier />
      <StudyTimer />
    </div>
  );
}

// "Home › Learn › Hands-on labs": where this page sits, with a link back to its section's index page.
function Crumbs({ path }: { path: string }) {
  const sec = sectionOf(path);
  if (!sec) return null;
  const atIndex = path === sec.item.href || path === sec.item.href.replace(/\/$/, '');
  return (
    <nav className="crumbs tiny" aria-label="Breadcrumb">
      <Link href="/"><T v={UI.home} /></Link><span aria-hidden>›</span>
      <span className="dim"><T v={sec.group.group} /></span><span aria-hidden>›</span>
      {atIndex ? <span aria-current="page">{sec.item.ico} <T v={sec.item.label} /></span> : <Link href={sec.item.href}>{sec.item.ico} <T v={sec.item.label} /></Link>}
    </nav>
  );
}

function NavLinkItem({ it, path, onPick }: { it: NavItem; path: string; onPick?: () => void }) {
  const on = isActive(path, it.href) || sectionOf(path)?.item.href === it.href;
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
  const sec = sectionOf(path);
  return (
    <div className="topnav" ref={ref} role="menubar" aria-label="Main navigation">
      {NAV.map((g, i) => {
        const active = path === '/' ? i === 0 : sec?.group === g;
        return (
          <div key={g.group.en} className={`dd ${open === i ? 'open' : ''}`} onMouseEnter={() => hover(i)} onMouseLeave={() => hover(null)}>
            <button className={`dd-btn ${active ? 'active' : ''}`} aria-haspopup="menu" aria-expanded={open === i}
              onClick={() => setOpen(open === i ? null : i)}
              onKeyDown={(e) => { if (e.key === 'ArrowDown') { e.preventDefault(); setOpen(i); setTimeout(() => ref.current?.querySelector<HTMLElement>('.dd.open .menu-item')?.focus(), 0); } }}>
              <T v={g.group} /><span className="caret" aria-hidden>▾</span>
            </button>
            {open === i && (
              <div className={`dd-menu ${i >= NAV.length - 1 ? 'right' : ''}`} role="menu"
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

// Steps the top bar down (fit 0 → 4) until nothing overflows: 1 drops the level name and bar, 2 drops the brand
// subtitle and XP label, 3 folds the menus into the ☰ button, 4 drops the brand name. Re-measured on resize and language change.
const MAX_FIT = 4;
function useFit(ref: React.RefObject<HTMLElement | null>, deps: unknown[]) {
  useLayoutEffect(() => {
    const el = ref.current; if (!el) return;
    const measure = () => {
      let f = 0; el.dataset.fit = '0';
      while (f < MAX_FIT && el.scrollWidth > el.clientWidth + 1) { f += 1; el.dataset.fit = String(f); }
    };
    measure();
    const ro = new ResizeObserver(() => measure());
    ro.observe(el);
    return () => ro.disconnect();
  }, deps); // eslint-disable-line react-hooks/exhaustive-deps
}

function TopBar({ path, drawer, onMenu }: { path: string; drawer: boolean; onMenu: () => void }) {
  const h = useHydrated();
  const { xp, streak, lang, theme, set, touchDay } = useGame();
  const [me, setMe] = useState<Me | null>(null);
  useEffect(() => { touchDay(); getMe().then(setMe); }, [touchDay]);
  const lv = levelOf(h ? xp : 0);
  const L = useLang();
  const ref = useRef<HTMLElement>(null);
  useFit(ref, [L, me?.user?.login, me?.configured, h]);
  return (
    <header className="topbar" ref={ref} data-fit="0">
      <button className="btn ghost sm menu-toggle" onClick={onMenu} aria-label={drawer ? 'Close menu' : 'Open menu'} aria-expanded={drawer}>{drawer ? '✕' : '☰'}</button>
      <Link href="/" className="brand" aria-label="DB GenAI Quest home">
        <img src="/logo.svg" alt="" width={32} height={32} className="brand-logo" />
        <span className="brand-name">DB GenAI Quest<small>Databricks GenAI Engineer</small></span>
      </Link>
      <NavMenus path={path} />
      <div className="spacer" />
      <Link href="/progress/" className="hud" title={`${lv.en} · ${lv.zh} · ${h ? xp : 0} XP · 🔥 ${h ? streak : 0}`} aria-label="Your progress">
        <b>Lv {lv.level}</b>
        <span className="hud-name">{L === 'zh' ? lv.zh : lv.en}</span>
        <span className="lvl-bar hud-bar" aria-hidden><i style={{ width: `${Math.round(lv.pct * 100)}%` }} /></span>
        <span className="hud-sep" aria-hidden />
        <span className="hud-xp">✦ {h ? xp.toLocaleString() : 0}<span className="hud-xpl">&nbsp;XP</span></span>
        <span className="hud-streak">🔥 {h ? streak : 0}</span>
      </Link>
      <div className="seg" role="group" aria-label="Language · 语言">
        {(['en', 'zh', 'both'] as const).map((k) => (
          <button key={k} className={h && lang === k ? 'on' : ''} onClick={() => set({ lang: k })} aria-pressed={h && lang === k} title={k === 'both' ? 'English + 中文' : undefined}>{k === 'en' ? 'EN' : k === 'zh' ? '中文' : 'EN+中'}</button>
        ))}
      </div>
      <button className="btn ghost sm icon-btn" onClick={() => set({ theme: theme === 'dark' ? 'light' : 'dark' })} aria-label="Toggle theme" title="Theme · 主题">{h && theme === 'light' ? '🌙' : '☀️'}</button>
      {me?.user ? (
        <Link href="/progress/" title={`Signed in as ${me.user.login}`} className="acct"><img className="avatar" src={me.user.avatar} alt={me.user.login} /></Link>
      ) : me?.configured ? (
        <a className="btn sm acct" href="/api/auth/login/" title="Sign in with GitHub to sync progress · 使用 GitHub 登录以同步进度">GitHub</a>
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
