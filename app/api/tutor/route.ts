// AI tutor. Streams a grounded, Socratic answer from Claude when ANTHROPIC_API_KEY is set;
// otherwise returns an offline answer composed from retrieved course content.
import Anthropic from '@anthropic-ai/sdk';
import { NextResponse } from 'next/server';
import { authConfigured, currentUser } from '@/lib/auth';
import { retrieve, type Doc } from '@/lib/retrieve';
import { taskById } from '@/lib/content';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type Mode = 'socratic' | 'explain' | 'quiz';
type Depth = 'quick' | 'standard' | 'deep';
type Lang = 'en' | 'zh' | 'both';
interface Body { messages: { role: 'user' | 'assistant'; content: string }[]; mode: Mode; depth: Depth; lang: Lang; task?: string; weak?: string[] }

const MODEL = process.env.TUTOR_MODEL || 'claude-opus-5-5';
const MAX_TURNS = 20, MAX_CHARS = 4000;
const hits = new Map<string, number[]>();
function limited(key: string) {
  const now = Date.now(); const w = (hits.get(key) ?? []).filter((t) => now - t < 60_000);
  w.push(now); hits.set(key, w);
  return w.length > 12;
}

function parse(raw: unknown): Body | null {
  if (!raw || typeof raw !== 'object') return null;
  const b = raw as Record<string, unknown>;
  if (!Array.isArray(b.messages) || !b.messages.length || b.messages.length > MAX_TURNS) return null;
  const messages = b.messages.map((m) => (m && typeof m === 'object' ? m as Record<string, unknown> : {}))
    .filter((m) => (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string' && m.content.trim())
    .map((m) => ({ role: m.role as 'user' | 'assistant', content: (m.content as string).slice(0, MAX_CHARS) }));
  if (!messages.length || messages[messages.length - 1].role !== 'user') return null;
  const pickOf = <T extends string>(v: unknown, opts: readonly T[], d: T) => (opts.includes(v as T) ? (v as T) : d);
  const task = typeof b.task === 'string' && /^\d\.\d$/.test(b.task) ? b.task : undefined;
  const weak = Array.isArray(b.weak) ? b.weak.filter((x): x is string => typeof x === 'string' && /^\d\.\d$/.test(x)).slice(0, 5) : [];
  return { messages, mode: pickOf(b.mode, ['socratic', 'explain', 'quiz'] as const, 'socratic'), depth: pickOf(b.depth, ['quick', 'standard', 'deep'] as const, 'standard'), lang: pickOf(b.lang, ['en', 'zh', 'both'] as const, 'en'), task, weak };
}

const SYSTEM = `You are the DB GenAI Quest tutor, an expert coach for the Databricks Certified Generative AI Engineer Associate exam.

How you teach:
- Ground every claim in the COURSE CONTEXT supplied with the learner's message. If the context does not cover something, say so plainly and point to the official Databricks documentation (docs.databricks.com) rather than guessing. Never invent feature limits, features, or exam requirements.
- Cite the lesson or glossary item you relied on with its id in square brackets, for example [2.1] or [term:rag].
- Never claim to know real exam questions, and never describe practice scores as Databricks exam scores or as a guarantee of passing.
- Prefer the exam's way of thinking: identify the constraint in a scenario (latency, cost, governance, scale, maintenance overhead) and explain why one design satisfies it better than plausible alternatives.
- Databricks renamed several products after the March 2026 exam guide. Always give both names when one appears: Mosaic AI Vector Search = Databricks AI Search; Genie Spaces = Genie Agents; Multi-Agent Supervisor = Supervisor Agent; AI Gateway = Unity Gateway; Mosaic AI Model Serving = Model Serving; Lakehouse Monitoring for GenAI = production monitoring; Databricks Asset Bundles = Declarative Automation Bundles.

Modes (given per request):
- socratic: do not hand over the answer at once. Ask one or two guiding questions that lead the learner to the key constraint, give a hint if they are stuck, and confirm or correct their reasoning. Reveal the full answer after two learner attempts or when they ask for it.
- explain: give a clear, structured explanation with a short worked example or comparison.
- quiz: write one original scenario question in the exam style (four options, or five with "choose two"), wait for the learner's answer, then explain every option.

Depth (given per request): quick = under 120 words; standard = under 300 words; deep = thorough, up to 700 words with a comparison table if useful.

Language (given per request): en = English only; zh = Simplified Chinese only, keeping Databricks product names in English and using standard Chinese terms (检索增强生成, 嵌入, 分块, 向量搜索, 防护机制, 评审器, 推理表, 提示词); both = English first, then a full Chinese rendering.

Use Markdown sparingly: short paragraphs, "- " bullets, **bold** for key terms, \`code\` for API names.`;

function contextBlock(docs: Doc[]) {
  return docs.map((d) => `[${d.id.startsWith('term:') || d.id.startsWith('svc:') ? d.id : d.task}] ${d.title.en} / ${d.title.zh}\n${d.text.en}\n${d.text.zh}`).join('\n\n---\n\n');
}

function offline(b: Body, docs: Doc[]) {
  const zh = b.lang === 'zh'; const both = b.lang === 'both';
  const head = zh ? '（离线模式：AI 导师未配置，以下内容摘自课程资料。）' : '(Offline mode: the AI tutor is not configured, so here is what the course material says.)';
  const parts = docs.slice(0, 3).map((d) => {
    const en = `**${d.title.en}** [${d.task ?? d.id}]\n${d.text.en.length > 700 ? `${d.text.en.slice(0, 700)}…` : d.text.en}`;
    const z = `**${d.title.zh}** [${d.task ?? d.id}]\n${d.text.zh.length > 400 ? `${d.text.zh.slice(0, 400)}…` : d.text.zh}`;
    return zh ? z : both ? `${en}\n\n${z}` : en;
  });
  const ask = b.mode === 'socratic'
    ? (zh ? '\n\n**思考题：**这个场景中最关键的约束是什么（延迟、成本、安全还是运维负担）？哪个设计最直接地满足它？' : '\n\n**Your turn:** what is the single most important constraint in your scenario (latency, cost, security, or operational overhead), and which design meets it most directly?')
    : '';
  if (!parts.length) return `${head}\n\n${zh ? '没有找到相关内容。请换个说法，或浏览课程与术语表。' : 'I could not find matching course content. Try rephrasing, or browse the lessons and glossary.'}`;
  return `${head}\n\n${parts.join('\n\n')}${ask}`;
}

export async function POST(req: Request) {
  let body: Body | null = null;
  try { body = parse(await req.json()); } catch { /* invalid JSON */ }
  if (!body) return NextResponse.json({ error: 'Invalid request' }, { status: 400 });
  const user = await currentUser();
  const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'local';
  if (limited(user ? `u${user.gid}` : ip)) return NextResponse.json({ error: 'Too many requests. Please wait a minute.' }, { status: 429 });

  const last = body.messages[body.messages.length - 1].content;
  const prev = body.messages.slice(-3, -1).map((m) => m.content).join(' ');
  const docs = retrieve(`${last} ${prev}`, 6, body.task);
  const hasKey = !!(process.env.ANTHROPIC_API_KEY || process.env.ANTHROPIC_AUTH_TOKEN);
  // Only signed-in users may spend API credits when sign-in is configured.
  const canUseAI = hasKey && (!authConfigured() || !!user);
  const headers = { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store', 'X-Tutor-Mode': canUseAI ? 'ai' : 'offline', 'X-Tutor-Sources': docs.map((d) => encodeURIComponent(`${d.id}|${d.link}`)).join(',') };
  if (!canUseAI) return new Response(offline(body, docs), { headers: { ...headers, 'X-Tutor-Reason': hasKey ? 'signin' : 'nokey' } });

  const t = body.task ? taskById(body.task) : null;
  const weak = body.weak?.length ? `Learner's weakest tasks from practice data: ${body.weak.join(', ')}. Where relevant, connect the answer to these.` : '';
  const framing = `MODE: ${body.mode} · DEPTH: ${body.depth} · LANGUAGE: ${body.lang}${t ? ` · CURRENT TASK: ${t.id} ${t.title.en}` : ''}\n${weak}\n\nCOURSE CONTEXT:\n${contextBlock(docs) || '(no matching course content)'}`;
  const messages: Anthropic.Beta.BetaMessageParam[] = body.messages.map((m, i) =>
    i === body!.messages.length - 1 ? { role: 'user', content: `${framing}\n\nLEARNER:\n${m.content}` } : { role: m.role, content: m.content });

  const client = new Anthropic();
  const encoder = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      try {
        const s = client.beta.messages.stream({
          model: MODEL,
          max_tokens: body!.depth === 'deep' ? 8000 : 4000,
          system: [{ type: 'text', text: SYSTEM, cache_control: { type: 'ephemeral' } }],
          output_config: { effort: body!.depth === 'deep' ? 'medium' : 'low' },
          betas: ['server-side-fallback-2026-07-01'],
          fallbacks: 'default',
          messages,
        });
        s.on('text', (txt) => controller.enqueue(encoder.encode(txt)));
        const final = await s.finalMessage();
        if (final.stop_reason === 'refusal') controller.enqueue(encoder.encode('\n\n(The tutor could not answer this request. Try rephrasing it as an exam-study question.)'));
        if (final.stop_reason === 'max_tokens') controller.enqueue(encoder.encode('\n\n…'));
      } catch (err) {
        const msg = err instanceof Anthropic.RateLimitError ? 'The tutor is busy (rate limited). Try again shortly.'
          : err instanceof Anthropic.AuthenticationError ? 'The tutor API key is invalid. Showing course material instead.'
          : err instanceof Anthropic.APIError ? `The tutor service returned an error (${err.status}).`
          : 'The tutor could not be reached.';
        console.error('tutor error', err instanceof Error ? err.message : err);
        controller.enqueue(encoder.encode(`\n\n${msg}\n\n${offline(body!, docs)}`));
      } finally { controller.close(); }
    },
  });
  return new Response(stream, { headers });
}
