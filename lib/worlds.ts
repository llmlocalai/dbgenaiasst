// Visual identity of the six exam-domain "worlds". Colors are CSS custom properties defined in globals.css.
import type { Bi, DomainId } from './types';

export interface World { id: DomainId; name: Bi; tagline: Bi; icon: string; color: string; glow: string }
export const WORLDS: Record<DomainId, World> = {
  D1: { id: 'D1', icon: '🧭', color: 'var(--d1)', glow: 'var(--d1-glow)', name: { en: "Architect's Atrium", zh: '架构师中庭' }, tagline: { en: 'Prompts, model tasks, chains, agent tools and Agent Bricks', zh: '提示词、模型任务、链、智能体工具与 Agent Bricks' } },
  D2: { id: 'D2', icon: '🗂️', color: 'var(--d2)', glow: 'var(--d2-glow)', name: { en: 'Lakehouse Docks', zh: '湖仓码头' }, tagline: { en: 'Source documents, parsing, chunking, Delta tables and retrieval quality', zh: '源文档、解析、分块、Delta 表与检索质量' } },
  D3: { id: 'D3', icon: '🤖', color: 'var(--d3)', glow: 'var(--d3-glow)', name: { en: 'Agent Foundry', zh: '智能体铸造厂' }, tagline: { en: 'Frameworks, MLflow, prompts, model selection and guardrails', zh: '框架、MLflow、提示词、模型选择与防护机制' } },
  D4: { id: 'D4', icon: '🚀', color: 'var(--d4)', glow: 'var(--d4-glow)', name: { en: 'Serving Spire', zh: '服务尖塔' }, tagline: { en: 'pyfunc, Unity Catalog, Vector Search, Model Serving, MCP, Apps and CI/CD', zh: 'pyfunc、Unity Catalog、Vector Search、Model Serving、MCP、Apps 与 CI/CD' } },
  D5: { id: 'D5', icon: '🛡️', color: 'var(--d5)', glow: 'var(--d5-glow)', name: { en: 'Unity Citadel', zh: 'Unity 堡垒' }, tagline: { en: 'Masking, input guardrails, licensing and problematic text', zh: '掩码、输入防护、许可与问题文本' } },
  D6: { id: 'D6', icon: '🔭', color: 'var(--d6)', glow: 'var(--d6-glow)', name: { en: 'MLflow Observatory', zh: 'MLflow 观测台' }, tagline: { en: 'Judges, scorers, SME feedback, inference tables and cost control', zh: '评审器、Scorer、专家反馈、推理表与成本控制' } },
};
export const DOMAIN_IDS: DomainId[] = ['D1', 'D2', 'D3', 'D4', 'D5', 'D6'];
export const domainOfTask = (task: string) => `D${task.split('.')[0]}` as DomainId;
