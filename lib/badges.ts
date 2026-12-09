// Achievements. Each badge is a pure predicate over learner state.
import type { Bi } from './types';

interface S {
  xp: number; streak: number; best: number;
  items: Record<string, { n: number; ok: number; lastOk: boolean; streak: number }>;
  lessons: Record<string, { read: string[]; checks: Record<string, boolean>; match?: number; podcast?: boolean }>;
  srs: Record<string, { reps: number }>;
  exams: { kind: string; pct: number; byDomain: Record<string, [number, number]> }[];
}
export interface Badge { id: string; icon: string; name: Bi; desc: Bi; test: (s: S) => boolean }

const answered = (s: S) => Object.keys(s.items).length;
const correctItems = (s: S) => Object.values(s.items).filter((i) => i.lastOk).length;
const lessonsTouched = (s: S) => Object.values(s.lessons).filter((l) => l.read.length > 0).length;
const domainOf = (task: string) => `D${task.split('.')[0]}`;

export const BADGES: Badge[] = [
  { id: 'first-step', icon: '🚀', name: { en: 'Liftoff', zh: '启航' }, desc: { en: 'Read your first lesson section.', zh: '阅读第一个课程小节。' }, test: (s) => lessonsTouched(s) >= 1 },
  { id: 'first-answer', icon: '🎯', name: { en: 'First Contact', zh: '初次交锋' }, desc: { en: 'Answer your first practice question.', zh: '回答第一道练习题。' }, test: (s) => answered(s) >= 1 },
  { id: 'q50', icon: '🧠', name: { en: 'Fifty Scenarios', zh: '五十个场景' }, desc: { en: 'Attempt 50 different questions.', zh: '尝试 50 道不同的题目。' }, test: (s) => answered(s) >= 50 },
  { id: 'q150', icon: '🏔️', name: { en: 'Summit Climber', zh: '登顶者' }, desc: { en: 'Attempt 150 different questions.', zh: '尝试 150 道不同的题目。' }, test: (s) => answered(s) >= 150 },
  { id: 'c100', icon: '💎', name: { en: 'Hundred Right', zh: '百题全对' }, desc: { en: '100 questions currently answered correctly.', zh: '当前有 100 道题回答正确。' }, test: (s) => correctItems(s) >= 100 },
  { id: 'streak3', icon: '🔥', name: { en: 'On Fire', zh: '火力全开' }, desc: { en: 'Study 3 days in a row.', zh: '连续学习 3 天。' }, test: (s) => s.best >= 3 },
  { id: 'streak7', icon: '⚡', name: { en: 'Week Warrior', zh: '一周勇士' }, desc: { en: 'Study 7 days in a row.', zh: '连续学习 7 天。' }, test: (s) => s.best >= 7 },
  { id: 'streak21', icon: '🌋', name: { en: 'Habit Forged', zh: '习惯铸成' }, desc: { en: 'Study 21 days in a row.', zh: '连续学习 21 天。' }, test: (s) => s.best >= 21 },
  { id: 'all-worlds', icon: '🗺️', name: { en: 'World Traveler', zh: '环游五界' }, desc: { en: 'Open a lesson in all five domains.', zh: '在全部五个领域中各开启一课。' }, test: (s) => new Set(Object.entries(s.lessons).filter(([, l]) => l.read.length).map(([t]) => domainOf(t))).size >= 5 },
  { id: 'scholar', icon: '📚', name: { en: 'Scholar', zh: '学者' }, desc: { en: 'Read sections in 10 different lessons.', zh: '在 10 个不同课程中阅读小节。' }, test: (s) => lessonsTouched(s) >= 10 },
  { id: 'cartographer', icon: '🧭', name: { en: 'Full Coverage', zh: '全面覆盖' }, desc: { en: 'Read sections in all 20 task lessons.', zh: '在全部 20 个任务课程中阅读小节。' }, test: (s) => lessonsTouched(s) >= 20 },
  { id: 'matchmaker', icon: '🧩', name: { en: 'Matchmaker', zh: '配对大师' }, desc: { en: 'Finish a matching game.', zh: '完成一次配对游戏。' }, test: (s) => Object.values(s.lessons).some((l) => (l.match ?? 0) > 0) },
  { id: 'listener', icon: '🎧', name: { en: 'Tuned In', zh: '用心聆听' }, desc: { en: 'Listen to a full audio lesson.', zh: '完整收听一节音频课。' }, test: (s) => Object.values(s.lessons).some((l) => l.podcast) },
  { id: 'cards50', icon: '🃏', name: { en: 'Card Shark', zh: '卡片高手' }, desc: { en: 'Review flashcards 50 times.', zh: '复习抽认卡 50 次。' }, test: (s) => Object.values(s.srs).reduce((a, c) => a + (c.reps || 0), 0) >= 50 },
  { id: 'hot-hand', icon: '🎰', name: { en: 'Hot Hand', zh: '手感火热' }, desc: { en: 'Get the same question right 3 times in a row.', zh: '同一道题连续答对 3 次。' }, test: (s) => Object.values(s.items).some((i) => i.streak >= 3) },
  { id: 'first-mock', icon: '⏱️', name: { en: 'Under the Clock', zh: '限时挑战' }, desc: { en: 'Submit any timed exam.', zh: '提交任意一次限时考试。' }, test: (s) => s.exams.length >= 1 },
  { id: 'full-mock', icon: '🏁', name: { en: 'Full Distance', zh: '全程完赛' }, desc: { en: 'Submit a full-length 75-question mock.', zh: '提交一次 75 题完整模拟考试。' }, test: (s) => s.exams.some((e) => e.kind === 'full') },
  { id: 'mock80', icon: '🏆', name: { en: 'Exam Ready Signal', zh: '备考就绪信号' }, desc: { en: 'Score 80%+ on a full-length mock.', zh: '完整模拟考试得分 80% 以上。' }, test: (s) => s.exams.some((e) => e.kind === 'full' && e.pct >= 80) },
  { id: 'xp5000', icon: '🌟', name: { en: 'Rising Star', zh: '冉冉新星' }, desc: { en: 'Earn 5,000 XP.', zh: '获得 5,000 经验值。' }, test: (s) => s.xp >= 5000 },
];

export const earnedBadges = (s: S) => BADGES.filter((b) => { try { return b.test(s); } catch { return false; } }).map((b) => b.id);
