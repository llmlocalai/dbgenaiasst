// Provenance, disclaimers, service-status changes and template evaluation.
import { PageHead } from '@/components/PageHead';
import { T } from '@/lib/i18n';
import { blueprint, lessons, questions, services } from '@/lib/content';
import type { Bi } from '@/lib/types';

export const metadata = { title: 'Sources & provenance' };

const STATUS: Bi[] = [
  { en: 'The exam guide (March 18, 2026) uses older product names. Databricks has since renamed them: Mosaic AI Vector Search is now Databricks AI Search; Genie Spaces are Genie Agents; Multi-Agent Supervisor is Supervisor Agent; AI Gateway is Unity Gateway; Mosaic AI Model Serving is Model Serving.', zh: '考试指南（2026 年 3 月 18 日）使用旧产品名称。Databricks 之后已更名：Mosaic AI Vector Search 现为 Databricks AI Search；Genie Spaces 现为 Genie Agents；Multi-Agent Supervisor 现为 Supervisor Agent；AI Gateway 现为 Unity Gateway；Mosaic AI Model Serving 现为 Model Serving。' },
  { en: 'Lakehouse Monitoring for GenAI is now called production monitoring; Databricks Asset Bundles are now Declarative Automation Bundles. Lessons show both names so the exam wording and the current UI both make sense.', zh: 'Lakehouse Monitoring for GenAI 现称生产监控（production monitoring）；Databricks Asset Bundles 现为 Declarative Automation Bundles。课程同时给出新旧名称，使考试措辞与当前界面都能对应。' },
  { en: 'The October 2026 revision of "Building RAG Agents with Agent Bricks" removed Knowledge Assistant and Supervisor Agent training, but the exam guide still lists them. Lesson 1.3 covers them from the documentation.', zh: '2026 年 10 月修订版“Building RAG Agents with Agent Bricks”删除了 Knowledge Assistant 与 Supervisor Agent 的内容，但考试指南仍列出它们。第 1.3 课依据官方文档讲解。' },
];

const COURSES: { name: string; url: string }[] = [
  { name: 'Building RAG Agents with Agent Bricks', url: 'https://customer-academy.databricks.com/learn/courses/5857/building-rag-agents-with-agent-bricks' },
  { name: 'Building Agentic Applications on Databricks', url: 'https://customer-academy.databricks.com/learn/courses/5856/building-agentic-applications-on-databricks' },
  { name: 'Agent Evaluation on Databricks', url: 'https://customer-academy.databricks.com/learn/courses/5062/agent-evaluation-on-databricks' },
  { name: 'Deploying and Monitoring Agent Applications on Databricks', url: 'https://customer-academy.databricks.com/learn/courses/5855/deploying-and-monitoring-agent-applications-on-databricks' },
];

const TEMPLATES: { name: string; verdict: Bi }[] = [
  { name: 'AIP-C01 Quest (own project)', verdict: { en: 'Adopted as the code base: lessons, audio lessons, exam simulator, FSRS flashcards, knowledge map, AI tutor, GitHub sign-in and Neon sync.', zh: '作为代码基础采用：课程、音频课、模拟考试、FSRS 记忆卡、知识图谱、AI 导师、GitHub 登录与 Neon 同步。' } },
  { name: 'CCDV-P (own project)', verdict: { en: 'Adopted. Reused its GitHub OAuth + signed-cookie session, Neon Postgres sync, event queue, FSRS flashcards, sound design, exam-runner patterns and item-writing rules.', zh: '采用。复用其 GitHub OAuth 与签名 Cookie 会话、Neon Postgres 同步、事件队列、FSRS 记忆卡、音效设计、考试运行模式和出题规范。' } },
  { name: 'shadcn/ui templates', verdict: { en: 'Evaluated for components. Not adopted wholesale: they would add Tailwind and Radix to a project whose design system already exists; their accessible patterns (focus rings, roles, keyboard support) were followed.', zh: '评估了组件。未整体采用：会为已有设计系统的项目引入 Tailwind 与 Radix；但遵循了其无障碍实践（焦点环、角色、键盘支持）。' } },
  { name: 'Frontkit LMS / LMSCN', verdict: { en: 'Evaluated for course-page layout (sidebar outline, progress ring, tabbed lesson). Layout ideas used; no code copied.', zh: '评估了课程页面布局（侧边大纲、进度环、标签式课程）。借鉴布局思路，未复制代码。' } },
  { name: 'Quizzler UI / Questify', verdict: { en: 'Evaluated for quiz interaction (option states, instant feedback, navigator grid). Interaction ideas used; no code or question content copied.', zh: '评估了测验交互（选项状态、即时反馈、导航网格）。借鉴交互思路，未复制代码或题目。' } },
];

export default function Page() {
  const bp = blueprint();
  const urls = new Set([...lessons().flatMap((l) => l.sources.map((s) => s.url)), ...questions().flatMap((q) => q.sources.map((s) => s.url)), ...services().map((s) => s.docs).filter(Boolean)]);
  const hosts: Record<string, number> = {};
  for (const u of urls) { try { const h = new URL(u).host; hosts[h] = (hosts[h] ?? 0) + 1; } catch { /* skip */ } }
  return (
    <>
      <PageHead eyebrow={{ en: 'Trust', zh: '可信度' }} title={{ en: 'Sources & provenance', zh: '来源与出处' }} sub={{ en: 'Where every piece of content comes from, what is an official requirement versus supplementary material, and what this tool does not claim.', zh: '每项内容的来源、哪些是官方要求、哪些是补充材料，以及本工具不做的承诺。' }} />
      <div className="stack">
        <div className="card" style={{ borderColor: 'color-mix(in srgb, var(--warn) 50%, transparent)' }}>
          <h3>⚠️ <T v={{ en: 'Important disclaimers', zh: '重要声明' }} /></h3>
          <ul className="col" style={{ paddingLeft: 18, margin: 0 }}>
            <li><T v={{ en: 'This is an independent study aid. It is not affiliated with, endorsed by, or produced by Databricks.', zh: '本工具为独立学习辅助工具，与 Databricks 无隶属、背书或合作关系。' }} /></li>
            <li><T v={{ en: 'All practice questions are original. None are copied from the real exam, exam dumps, or commercial question banks, and they do not predict actual exam questions.', zh: '所有练习题均为原创，未抄袭真实考题、泄题资料或商业题库，也不预测真实考题。' }} /></li>
            <li><T v={{ en: 'Practice percentages and the readiness indicator are not Databricks exam scores and do not guarantee passing.', zh: '练习正确率和备考就绪度不是 Databricks 考试分数，也不保证通过考试。' }} /></li>
            <li><T v={{ en: 'Databricks features change quickly. Where content depends on a limit or status, it cites the Databricks documentation page it was checked against; verify before relying on it in production.', zh: 'Databricks 功能变化很快。凡依赖具体限制或状态的内容都引用了核对过的 Databricks 文档页面；用于生产前请再次确认。' }} /></li>
          </ul>
        </div>
        <div className="card">
          <h3>📜 <T v={{ en: 'Controlling source: the official exam guide', zh: '权威来源：官方考试指南' }} /></h3>
          <p className="small"><T v={{ en: `The six sections, their weights and the 56 objectives come only from the official exam guide (published March 18, 2026). The grouping into 18 lessons is ours; the objective wording is unchanged. Databricks publishes the guide in English only, so the Chinese objective text is this course's translation.`, zh: `六个部分、权重和 56 项目标仅来自官方考试指南（2026 年 3 月 18 日发布）。分为 18 节课是本课程的编排，目标原文未改动。Databricks 仅提供英文版指南，中文目标文本为本课程的翻译。` }} /></p>
          <ul className="small" style={{ paddingLeft: 18 }}><li>{bp.source.en}</li></ul>
          <h3>🎓 <T v={{ en: 'Recommended Databricks Academy courses', zh: '推荐的 Databricks Academy 课程' }} /></h3>
          <ul className="small" style={{ paddingLeft: 18 }}>{COURSES.map((c) => <li key={c.url}><a href={c.url} target="_blank" rel="noreferrer">{c.name}</a></li>)}</ul>
        </div>
        <div className="card">
          <h3>🧭 <T v={{ en: 'Verified requirement vs supplementary material', zh: '官方要求与补充材料' }} /></h3>
          <ul className="small col" style={{ paddingLeft: 18, margin: 0 }}>
            <li><T v={{ en: 'Every lesson section, flashcard and question is tagged with the official objective IDs it supports (see the coverage matrix).', zh: '每个课程小节、记忆卡和题目都标注了其支持的官方目标编号（见覆盖矩阵）。' }} /></li>
            <li><T v={{ en: 'Sections marked "supplementary" add context that is helpful but not stated in the exam guide.', zh: '标记为“补充”的小节提供有益背景，但并非考试指南明确列出的内容。' }} /></li>
            <li><T v={{ en: 'Feature facts (limits, defaults, statuses) are drawn from Databricks and MLflow documentation and cited per item.', zh: '功能事实（限制、默认值、状态）取自 Databricks 与 MLflow 文档，并逐条引用。' }} /></li>
          </ul>
        </div>
        <div className="card">
          <h3>🔄 <T v={{ en: 'Product renames and course changes reflected in the content', zh: '内容中已反映的产品更名与课程变化' }} /></h3>
          <ul className="small col" style={{ paddingLeft: 18, margin: 0 }}>{STATUS.map((s, i) => <li key={i}><T v={s} /></li>)}</ul>
        </div>
        <div className="card">
          <h3>🔗 <T v={{ en: `Cited sources: ${urls.size} unique URLs`, zh: `引用来源：${urls.size} 个唯一链接` }} /></h3>
          <div className="row">{Object.entries(hosts).sort((a, b) => b[1] - a[1]).map(([h, n]) => <span key={h} className="chip">{h} · {n}</span>)}</div>
        </div>
        <div className="card">
          <h3>🧱 <T v={{ en: 'Templates evaluated', zh: '模板评估' }} /></h3>
          <div className="col" style={{ gap: 8 }}>{TEMPLATES.map((t) => <div key={t.name} className="small"><b>{t.name}</b> — <T v={t.verdict} /></div>)}</div>
        </div>
      </div>
    </>
  );
}
