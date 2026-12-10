import { NextResponse } from 'next/server';
import { COURSE_COOKIE } from '@/lib/courseAuth';
export const dynamic = 'force-dynamic';
export async function POST(req: Request) {
  const res = NextResponse.redirect(`${new URL(req.url).origin}/course/`, 303);
  res.cookies.delete(COURSE_COOKIE);
  return res;
}
