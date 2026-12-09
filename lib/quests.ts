// Daily quests: three per day, chosen deterministically from the date so every device shows the same set.
import type { Bi } from './types';
import type { DayLog } from './store';

export interface Quest { id: string; icon: string; title: Bi; goal: number; xp: number; metric: keyof Omit<DayLog, 'date'>; href: string }
const POOL: Quest[] = [
  { id: 'answer10', icon: '🎯', title: { en: 'Answer 10 scenario questions', zh: '回答 10 道场景题' }, goal: 10, xp: 60, metric: 'answered', href: '/practice/' },
  { id: 'answer25', icon: '🏹', title: { en: 'Answer 25 scenario questions', zh: '回答 25 道场景题' }, goal: 25, xp: 120, metric: 'answered', href: '/practice/' },
  { id: 'correct8', icon: '✅', title: { en: 'Get 8 answers right', zh: '答对 8 道题' }, goal: 8, xp: 70, metric: 'correct', href: '/practice/' },
  { id: 'correct15', icon: '💯', title: { en: 'Get 15 answers right', zh: '答对 15 道题' }, goal: 15, xp: 110, metric: 'correct', href: '/practice/' },
  { id: 'cards15', icon: '🃏', title: { en: 'Review 15 flashcards', zh: '复习 15 张抽认卡' }, goal: 15, xp: 50, metric: 'cards', href: '/flashcards/' },
  { id: 'cards30', icon: '🗂️', title: { en: 'Review 30 flashcards', zh: '复习 30 张抽认卡' }, goal: 30, xp: 90, metric: 'cards', href: '/flashcards/' },
  { id: 'read3', icon: '📘', title: { en: 'Read 3 lesson sections', zh: '阅读 3 个课程小节' }, goal: 3, xp: 50, metric: 'sections', href: '/learn/' },
  { id: 'read6', icon: '📚', title: { en: 'Read 6 lesson sections', zh: '阅读 6 个课程小节' }, goal: 6, xp: 90, metric: 'sections', href: '/learn/' },
  { id: 'focus20', icon: '⏳', title: { en: 'Study for 20 minutes', zh: '学习 20 分钟' }, goal: 1200, xp: 80, metric: 'seconds', href: '/learn/' },
];
const hash = (s: string) => { let h = 2166136261; for (const c of s) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
export function questsFor(date: string): Quest[] {
  const groups = [POOL.filter((q) => q.metric === 'answered' || q.metric === 'correct'), POOL.filter((q) => q.metric === 'cards'), POOL.filter((q) => q.metric === 'sections' || q.metric === 'seconds')];
  return groups.map((g, i) => g[hash(date + i) % g.length]);
}
