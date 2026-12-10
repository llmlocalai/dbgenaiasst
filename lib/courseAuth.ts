// Username + password sign-in for the course originals (/course). Credentials live only in env vars:
// COURSE_USER and COURSE_PASSWORD. A signed, httpOnly cookie remembers the sign-in for 30 days; changing the
// password (or COURSE_KEY) invalidates every existing cookie.
import crypto from 'node:crypto';
import { cookies } from 'next/headers';

export const COURSE_COOKIE = 'dbg_course';
const DAYS = 30;
export const passwordConfigured = () => !!(process.env.COURSE_USER && process.env.COURSE_PASSWORD);
const key = () => crypto.createHash('sha256').update(`dbgenai-course:${process.env.COURSE_USER}:${process.env.COURSE_PASSWORD}:${process.env.COURSE_KEY ?? ''}`).digest();
const sign = (body: string) => crypto.createHmac('sha256', key()).update(body).digest('base64url');
const same = (a: string, b: string) => {
  const x = crypto.createHash('sha256').update(a).digest(); const y = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(x, y);
};

export function checkPassword(user: string, pass: string): boolean {
  if (!passwordConfigured()) return false;
  // Evaluate both so timing does not reveal which one was wrong.
  const u = same(user.trim().toLowerCase(), (process.env.COURSE_USER as string).trim().toLowerCase());
  const p = same(pass, process.env.COURSE_PASSWORD as string);
  return u && p;
}
export function makeCourseCookie(): { value: string; maxAge: number } {
  const body = Buffer.from(JSON.stringify({ u: process.env.COURSE_USER, exp: Date.now() + DAYS * 864e5 })).toString('base64url');
  return { value: `${body}.${sign(body)}`, maxAge: DAYS * 86400 };
}
export async function hasCourseCookie(): Promise<boolean> {
  if (!passwordConfigured()) return false;
  const v = (await cookies()).get(COURSE_COOKIE)?.value;
  if (!v) return false;
  const [body, mac] = v.split('.');
  if (!body || !mac) return false;
  const want = sign(body);
  if (want.length !== mac.length || !crypto.timingSafeEqual(Buffer.from(want), Buffer.from(mac))) return false;
  try { return (JSON.parse(Buffer.from(body, 'base64url').toString()) as { exp: number }).exp > Date.now(); } catch { return false; }
}

// Slows password guessing: at most 5 failed tries per IP per 15 minutes on each server instance.
const fails = new Map<string, { n: number; until: number }>();
export function limited(ip: string): boolean {
  const f = fails.get(ip);
  return !!f && f.n >= 5 && f.until > Date.now();
}
export function recordFail(ip: string) {
  const f = fails.get(ip);
  const fresh = !f || f.until < Date.now();
  fails.set(ip, { n: fresh ? 1 : f.n + 1, until: Date.now() + 15 * 60e3 });
}
export const clearFails = (ip: string) => fails.delete(ip);
