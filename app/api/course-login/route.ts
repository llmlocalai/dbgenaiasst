import { NextResponse } from 'next/server';
import { checkPassword, clearFails, COURSE_COOKIE, limited, makeCourseCookie, passwordConfigured, recordFail } from '@/lib/courseAuth';
export const dynamic = 'force-dynamic';

const safeNext = (v: unknown) => (typeof v === 'string' && /^\/course\/[a-z0-9\-/]*$/i.test(v) ? v : '/course/');

export async function POST(req: Request) {
  const origin = new URL(req.url).origin;
  const ip = (req.headers.get('x-forwarded-for') || '').split(',')[0].trim() || 'local';
  let user = ''; let pass = ''; let next = '/course/';
  try {
    const form = await req.formData();
    user = String(form.get('user') ?? '').slice(0, 100);
    pass = String(form.get('pass') ?? '').slice(0, 200);
    next = safeNext(form.get('next'));
  } catch { return NextResponse.redirect(`${origin}/course/?err=bad`, 303); }
  if (!passwordConfigured()) return NextResponse.redirect(`${origin}${next}?err=off`, 303);
  if (limited(ip)) return NextResponse.redirect(`${origin}${next}?err=wait`, 303);
  if (!checkPassword(user, pass)) {
    recordFail(ip);
    await new Promise((r) => setTimeout(r, 800));
    return NextResponse.redirect(`${origin}${next}?err=wrong`, 303);
  }
  clearFails(ip);
  const c = makeCourseCookie();
  const res = NextResponse.redirect(`${origin}${next}`, 303);
  res.cookies.set(COURSE_COOKIE, c.value, { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/', maxAge: c.maxAge });
  return res;
}
