'use client';
// Shown instead of the course originals when the visitor may not open them.
import { T } from '@/lib/i18n';

export default function CourseGate({ reason }: { reason: 'signin' | 'denied' | 'missing' }) {
  return (
    <div className="card pad-lg" style={{ maxWidth: 720 }}>
      <h2 style={{ marginTop: 0 }}>🔒 <T v={{ en: 'Course originals are private', zh: '课程原文仅限本人查看' }} /></h2>
      {reason === 'signin' && <>
        <p><T v={{ en: 'These pages show the original Databricks Academy notebooks, which are copyrighted course material. Sign in with the GitHub account that owns this study app to open them.', zh: '这些页面展示的是 Databricks Academy 的原始笔记本，属于受版权保护的课程材料。请使用拥有本学习应用的 GitHub 账户登录后查看。' }} /></p>
        <a className="btn primary" href="/api/auth/login/">GitHub <T v={{ en: 'sign in', zh: '登录' }} /></a>
      </>}
      {reason === 'denied' && <p><T v={{ en: 'Your account is signed in but is not on the list allowed to open the course originals.', zh: '你已登录，但该账户不在可查看课程原文的名单中。' }} /></p>}
      {reason === 'missing' && <p><T v={{ en: 'The course originals are not available on this server. They are built locally with scripts/build_course.mjs.', zh: '此服务器上没有课程原文。它们需在本地用 scripts/build_course.mjs 生成。' }} /></p>}
      <p className="small muted"><T v={{ en: 'The hands-on labs, which retell every notebook in our own words, are open to everyone.', zh: '用我们自己的话复述每个笔记本的动手实验，对所有人开放。' }} /> <a href="/labs/" style={{ color: 'var(--accent)' }}>/labs →</a></p>
    </div>
  );
}
