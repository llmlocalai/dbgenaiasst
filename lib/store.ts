'use client';
// Learner state: persisted in the browser (localStorage) and synced to Postgres by lib/sync.ts.
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { createEmptyCard, fsrs, generatorParameters, type Card as FCard, type Grade } from 'ts-fsrs';
import { track } from './events';
import { BADGES, earnedBadges } from './badges';

const scheduler = fsrs(generatorParameters({ enable_fuzz: true, request_retention: 0.9, maximum_interval: 60 }));

export type Lang = 'en' | 'zh' | 'both';
export type Theme = 'dark' | 'light' | 'system';
export interface LessonProg { read: string[]; checks: Record<string, boolean>; match?: number; podcast?: boolean; visitedAt?: number }
export interface ItemLog { n: number; ok: number; lastOk: boolean; at: number; ms?: number; streak: number }
export interface ExamItem { id: string; picks: number[]; ok: boolean; flagged?: boolean; unscored?: boolean; ms?: number; order?: number[] }
export interface ExamLog {
  id: string; kind: 'full' | 'domain' | 'task' | 'quick'; title: string; at: number; startedAt: number; seconds: number;
  total: number; scored: number; correct: number; pct: number; byDomain: Record<string, [number, number]>; items: ExamItem[];
}
export interface DayLog { date: string; answered: number; correct: number; cards: number; sections: number; seconds: number }
export interface Toast { id: number; text: string; kind: 'xp' | 'level' | 'badge' | 'info' }

interface State {
  lang: Lang; theme: Theme; sfx: boolean; speed: number;
  xp: number; streak: number; best: number; lastDay: string; freezes: number; examDate: string;
  day: DayLog; history: Record<string, Omit<DayLog, 'date'>>; claimed: Record<string, string[]>;
  lessons: Record<string, LessonProg>; items: Record<string, ItemLog>; srs: Record<string, FCard>;
  exams: ExamLog[]; badges: Record<string, number>; toasts: Toast[];

  set: (p: Partial<State>) => void;
  addXp: (n: number, why?: string) => void;
  touchDay: () => void;
  bump: (k: 'answered' | 'correct' | 'cards' | 'sections' | 'seconds', n?: number) => void;
  readSection: (task: string, sec: string) => void;
  setCheck: (task: string, key: string, ok: boolean) => void;
  setLesson: (task: string, patch: Partial<LessonProg>) => void;
  logAnswer: (a: { id: string; domain: string; task: string; picks: number[]; ok: boolean; ms?: number; source: string; examId?: string }) => number;
  ensureCards: (ids: string[]) => void;
  reviewCard: (id: string, grade: Grade) => void;
  dueIds: (ids: string[]) => string[];
  addExam: (e: ExamLog) => void;
  claimQuest: (id: string, xp: number) => void;
  dismissToast: (id: number) => void;
  reset: () => void;
}

export const LEVELS = [
  { xp: 0, en: 'Cloud Cadet', zh: '云端学员' },
  { xp: 250, en: 'Prompt Apprentice', zh: '提示学徒' },
  { xp: 700, en: 'Embedding Explorer', zh: '嵌入探索者' },
  { xp: 1400, en: 'RAG Builder', zh: 'RAG 构建者' },
  { xp: 2400, en: 'Agent Engineer', zh: '智能体工程师' },
  { xp: 3800, en: 'Guardrail Keeper', zh: '防护机制守护者' },
  { xp: 5600, en: 'Pipeline Architect', zh: '管道架构师' },
  { xp: 7800, en: 'GenAI Professional', zh: '生成式 AI 专家' },
  { xp: 10500, en: 'Principal GenAI Architect', zh: '首席生成式 AI 架构师' },
  { xp: 14000, en: 'Lakehouse Legend', zh: '湖仓传奇' },
];
export function levelOf(xp: number) {
  let i = 0;
  for (let k = 0; k < LEVELS.length; k++) if (xp >= LEVELS[k].xp) i = k;
  const next = LEVELS[i + 1];
  return { i, level: i + 1, ...LEVELS[i], next, pct: next ? (xp - LEVELS[i].xp) / (next.xp - LEVELS[i].xp) : 1 };
}

export const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const daysBetween = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / 86400000);
const emptyDay = (date: string): DayLog => ({ date, answered: 0, correct: 0, cards: 0, sections: 0, seconds: 0 });
const emptyLesson = (): LessonProg => ({ read: [], checks: {} });
const DEFAULT_EXAM = (() => { const d = new Date(); d.setDate(d.getDate() + 30); return d.toISOString().slice(0, 10); })();
let toastSeq = 1;

const initial = () => ({
  lang: 'en' as Lang, theme: 'dark' as Theme, sfx: true, speed: 1,
  xp: 0, streak: 0, best: 0, lastDay: '', freezes: 1, examDate: DEFAULT_EXAM,
  day: emptyDay(today()), history: {}, claimed: {},
  lessons: {}, items: {}, srs: {}, exams: [], badges: {}, toasts: [] as Toast[],
});

export const useGame = create<State>()(
  persist(
    (set, get) => {
      const toast = (text: string, kind: Toast['kind']) => set({ toasts: [...get().toasts, { id: toastSeq++, text, kind }].slice(-4) });
      const checkBadges = () => {
        const s = get();
        const have = s.badges;
        const fresh = earnedBadges(s).filter((id) => !have[id]);
        if (!fresh.length) return;
        const now = Date.now();
        set({ badges: { ...have, ...Object.fromEntries(fresh.map((id) => [id, now])) } });
        fresh.forEach((id) => { const b = BADGES.find((x) => x.id === id); if (b) toast(`🏅 ${b.name.en} · ${b.name.zh}`, 'badge'); });
      };
      return {
        ...initial(),
        set: (p) => set(p),

        touchDay: () => {
          const t = today(); const s = get();
          if (s.day.date !== t) {
            const { date, ...rest } = s.day;
            set({ history: date ? { ...s.history, [date]: rest } : s.history, day: emptyDay(t) });
          }
          if (s.lastDay === t) return;
          let streak = 1; let freezes = s.freezes;
          if (s.lastDay) {
            const gap = daysBetween(s.lastDay, t);
            if (gap === 1) streak = s.streak + 1;
            else if (gap > 1 && freezes >= gap - 1) { streak = s.streak + 1; freezes -= gap - 1; }
          }
          if (streak % 7 === 0 && freezes < 3) freezes += 1;
          set({ lastDay: t, streak, freezes, best: Math.max(s.best, streak) });
        },

        bump: (k, n = 1) => { get().touchDay(); set({ day: { ...get().day, [k]: get().day[k] + n } }); },

        addXp: (n, why) => {
          get().touchDay();
          const before = levelOf(get().xp).i;
          const xp = Math.max(0, get().xp + n);
          set({ xp });
          if (n > 0 && why) toast(`+${n} XP · ${why}`, 'xp');
          const after = levelOf(xp);
          if (after.i > before) toast(`⬆ Level ${after.level}: ${after.en} · ${after.zh}`, 'level');
          checkBadges();
        },

        readSection: (task, sec) => {
          const p = get().lessons[task] ?? emptyLesson();
          if (p.read.includes(sec)) return;
          track('section', task, { sec });
          set({ lessons: { ...get().lessons, [task]: { ...p, read: [...p.read, sec], visitedAt: Date.now() } } });
          get().bump('sections');
          get().addXp(10, 'Section read · 阅读完成');
        },
        setCheck: (task, key, ok) => {
          const p = get().lessons[task] ?? emptyLesson();
          const first = !(key in p.checks);
          set({ lessons: { ...get().lessons, [task]: { ...p, checks: { ...p.checks, [key]: ok || !!p.checks[key] } } } });
          track('check', task, { key, ok });
          if (first && ok) get().addXp(8, 'Knowledge check · 知识检查');
        },
        setLesson: (task, patch) => {
          const p = get().lessons[task] ?? emptyLesson();
          set({ lessons: { ...get().lessons, [task]: { ...p, ...patch, visitedAt: Date.now() } } });
          checkBadges();
        },

        logAnswer: ({ id, domain, task, picks, ok, ms, source, examId }) => {
          track('answer', id, { domain, task, picks, ok, ms, source, examId });
          const prev = get().items[id];
          const log: ItemLog = { n: (prev?.n ?? 0) + 1, ok: (prev?.ok ?? 0) + (ok ? 1 : 0), lastOk: ok, at: Date.now(), ms, streak: ok ? (prev?.streak ?? 0) + 1 : 0 };
          set({ items: { ...get().items, [id]: log } });
          get().bump('answered'); if (ok) get().bump('correct');
          const xp = source === 'exam' ? 0 : ok ? (prev ? 6 : 12) : 2;
          if (xp) get().addXp(xp, ok ? 'Correct · 回答正确' : 'Attempted · 已作答');
          else checkBadges();
          return xp;
        },

        ensureCards: (ids) => {
          const srs = { ...get().srs }; let changed = false;
          for (const id of ids) if (!srs[id]) { srs[id] = createEmptyCard(new Date()); changed = true; }
          if (changed) set({ srs });
        },
        reviewCard: (id, grade) => {
          const card = get().srs[id] ?? createEmptyCard(new Date());
          const next = scheduler.next(card, new Date(), grade).card;
          set({ srs: { ...get().srs, [id]: next } });
          track('card', id, { grade });
          get().bump('cards');
          get().addXp(grade >= 3 ? 4 : 2);
        },
        dueIds: (ids) => {
          const now = Date.now(); const srs = get().srs;
          return ids.filter((id) => { const c = srs[id]; return !c || new Date(c.due).getTime() <= now; });
        },

        addExam: (e) => {
          track('exam', e.id, { kind: e.kind, title: e.title, total: e.total, scored: e.scored, correct: e.correct, pct: e.pct, byDomain: e.byDomain, seconds: e.seconds, items: e.items });
          set({ exams: [...get().exams, e].slice(-60) });
          get().addXp(Math.round(e.correct * 3 + (e.kind === 'full' ? 150 : 40)), 'Exam submitted · 考试已提交');
        },
        claimQuest: (id, xp) => {
          const t = today(); const c = get().claimed[t] ?? [];
          if (c.includes(id)) return;
          set({ claimed: { [t]: [...c, id] } });
          get().addXp(xp, 'Daily quest · 每日任务');
        },
        dismissToast: (id) => set({ toasts: get().toasts.filter((t) => t.id !== id) }),
        reset: () => set(initial()),
      };
    },
    {
      name: 'dbgenai-quest',
      version: 1,
      partialize: (s) => { const { toasts, ...rest } = s; void toasts; return rest as unknown as State; },
    },
  ),
);
