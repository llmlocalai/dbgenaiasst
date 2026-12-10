'use client';
// Shown instead of the course originals when the visitor has not signed in: a username + password form.
import { useEffect, useState } from 'react';
import { T } from '@/lib/i18n';
import type { Bi } from '@/lib/types';

const ERR: Record<string, Bi> = {
  wrong: { en: 'Wrong username or password.', zh: '用户名或密码错误。' },
  wait: { en: 'Too many tries. Wait 15 minutes and try again.', zh: '尝试次数过多，请 15 分钟后再试。' },
  off: { en: 'Password sign-in is not set up on this server yet.', zh: '此服务器尚未设置密码登录。' },
  bad: { en: 'Something went wrong. Please try again.', zh: '出现问题，请重试。' },
};

export default function CourseGate({ reason }: { reason: 'signin' | 'denied' | 'missing' }) {
  const [err, setErr] = useState<string | null>(null);
  const [next, setNext] = useState('/course/');
  useEffect(() => {
    setErr(new URLSearchParams(window.location.search).get('err'));
    setNext(window.location.pathname);
  }, []);

  if (reason === 'missing') {
    return (
      <div className="card pad-lg" style={{ maxWidth: 720 }}>
        <h2 style={{ marginTop: 0 }}>📚 <T v={{ en: 'Course originals unavailable', zh: '课程原文暂不可用' }} /></h2>
        <p><T v={{ en: 'The course originals are not available on this server yet.', zh: '此服务器上暂时没有课程原文。' }} /></p>
        <p className="small muted"><T v={{ en: 'The hands-on labs, which retell every notebook in our own words, are open to everyone.', zh: '用我们自己的话复述每个笔记本的动手实验，对所有人开放。' }} /> <a href="/labs/" style={{ color: 'var(--accent)' }}>/labs →</a></p>
      </div>
    );
  }
  return (
    <div className="card pad-lg" style={{ maxWidth: 520 }}>
      <h2 style={{ marginTop: 0 }}>🔒 <T v={{ en: 'Sign in to read the course originals', zh: '登录后阅读课程原文' }} /></h2>
      <p className="small"><T v={{ en: 'These pages show the original Databricks Academy notebooks, which are copyrighted course material, so they need a sign-in.', zh: '这些页面展示 Databricks Academy 的原始笔记本，属于受版权保护的课程材料，因此需要登录。' }} /></p>
      {err && ERR[err] && <p role="alert" style={{ color: 'var(--danger, #f87171)' }}><T v={ERR[err]} /></p>}
      <form method="post" action="/api/course-login/" className="col" style={{ gap: 10 }}>
        <input type="hidden" name="next" value={next} />
        <label className="col" style={{ gap: 4 }}>
          <span className="tiny muted"><T v={{ en: 'Username', zh: '用户名' }} /></span>
          <input className="input" name="user" autoComplete="username" required />
        </label>
        <label className="col" style={{ gap: 4 }}>
          <span className="tiny muted"><T v={{ en: 'Password', zh: '密码' }} /></span>
          <input className="input" name="pass" type="password" autoComplete="current-password" required />
        </label>
        <button className="btn primary" type="submit"><T v={{ en: 'Sign in', zh: '登录' }} /></button>
      </form>
      <p className="small muted" style={{ marginTop: 14 }}><T v={{ en: 'The hands-on labs, which retell every notebook in our own words, are open to everyone.', zh: '用我们自己的话复述每个笔记本的动手实验，对所有人开放。' }} /> <a href="/labs/" style={{ color: 'var(--accent)' }}>/labs →</a></p>
    </div>
  );
}

// Shown above the course originals once signed in: says how access was granted and offers sign-out,
// so it is always clear that these pages are behind a sign-in.
export function CourseSession({ via }: { via: 'dev' | 'password' | 'github' }) {
  const how: Record<typeof via, Bi> = {
    password: { en: 'Signed in with the course username and password (remembered for 30 days on this browser).', zh: '已使用课程用户名和密码登录（此浏览器会记住 30 天）。' },
    github: { en: 'Signed in through your GitHub account, which is on the allowed list.', zh: '已通过你的 GitHub 账户登录（该账户在允许名单中）。' },
    dev: { en: 'Local development server: the sign-in is skipped here.', zh: '本地开发服务器：此处跳过登录。' },
  };
  return (
    <div className="notice row between" style={{ marginBottom: 16, gap: 10 }}>
      <span>🔓 <T v={{ en: 'Private pages.', zh: '私有页面。' }} /> <T v={how[via]} /></span>
      {via === 'password' && <form method="post" action="/api/course-logout/"><button className="btn sm" type="submit"><T v={{ en: 'Sign out', zh: '退出登录' }} /></button></form>}
      {via === 'github' && <a className="btn sm" href="/api/auth/logout/"><T v={{ en: 'Sign out of GitHub', zh: '退出 GitHub 登录' }} /></a>}
    </div>
  );
}
