'use client';
// Bilingual rendering. The learner picks English, 中文, or both (side by side / stacked).
import type { Bi } from './types';
import { useGame, type Lang } from './store';
import { useHydrated } from './useHydrated';

export function useLang(): Lang {
  const lang = useGame((s) => s.lang);
  const h = useHydrated();
  return h ? lang : 'en';
}
// Pick one string for places that cannot show two (titles, buttons, aria labels).
export function pick(v: Bi | undefined, lang: Lang) { if (!v) return ''; return lang === 'zh' ? v.zh || v.en : v.en || v.zh; }

// Inline bilingual text. In "both" mode the Chinese follows in a muted span.
export function T({ v, className }: { v: Bi | undefined; className?: string }) {
  const lang = useLang();
  if (!v) return null;
  if (lang === 'both') return <span className={className}>{v.en}<span className="zh-inline" lang="zh-CN"> · {v.zh}</span></span>;
  return <span className={className} lang={lang === 'zh' ? 'zh-CN' : 'en'}>{lang === 'zh' ? v.zh : v.en}</span>;
}

// UI chrome strings.
export const UI = {
  home: { en: 'Home', zh: '首页' }, roadmap: { en: 'Roadmap', zh: '路线图' }, learn: { en: 'Learn', zh: '学习' },
  practice: { en: 'Practice', zh: '练习' }, exam: { en: 'Exam Simulator', zh: '模拟考试' }, cards: { en: 'Flashcards', zh: '抽认卡' },
  games: { en: 'Arcade', zh: '游戏厅' }, map: { en: 'Knowledge Map', zh: '知识图谱' }, services: { en: 'Services', zh: '服务百科' },
  glossary: { en: 'Glossary', zh: '术语表' }, tutor: { en: 'AI Tutor', zh: 'AI 导师' }, listen: { en: 'Listen', zh: '音频课' },
  progress: { en: 'Progress', zh: '学习进度' }, blueprint: { en: 'Blueprint', zh: '考试蓝图' }, sources: { en: 'Sources', zh: '资料来源' },
  start: { en: 'Start', zh: '开始' }, continue: { en: 'Continue', zh: '继续' }, check: { en: 'Check answer', zh: '提交答案' },
  next: { en: 'Next', zh: '下一题' }, prev: { en: 'Previous', zh: '上一题' }, submit: { en: 'Submit exam', zh: '交卷' },
  correct: { en: 'Correct', zh: '回答正确' }, incorrect: { en: 'Not quite', zh: '回答错误' }, explanation: { en: 'Explanation', zh: '解析' },
  selectN: { en: 'Select', zh: '选择' }, flag: { en: 'Mark for review', zh: '标记复查' }, review: { en: 'Review', zh: '复查' },
  domain: { en: 'Domain', zh: '领域' }, task: { en: 'Task', zh: '任务' }, skill: { en: 'Skill', zh: '技能' },
  sources_: { en: 'Sources', zh: '来源' }, knowledge: { en: 'Knowledge points', zh: '知识点' }, why: { en: 'Why', zh: '原因' },
} satisfies Record<string, Bi>;
