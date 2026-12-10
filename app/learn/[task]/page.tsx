import { notFound } from 'next/navigation';
import LessonClient from '@/components/LessonClient';
import { allTasks, lesson, questions, serviceNames, taskById, videoLesson, videoMedia, labsFor } from '@/lib/content';

export const dynamicParams = false;
export function generateStaticParams() { return allTasks().map((t) => ({ task: t.id })); }
export async function generateMetadata({ params }: { params: Promise<{ task: string }> }) {
  const { task } = await params; const t = taskById(task);
  return { title: t ? `Task ${t.id}: ${t.title.en}` : 'Lesson' };
}
export default async function LessonPage({ params }: { params: Promise<{ task: string }> }) {
  const { task } = await params;
  const t = taskById(task); if (!t) notFound();
  const l = lesson(task);
  const ids = allTasks().map((x) => x.id); const i = ids.indexOf(task);
  if (!l) return <div className="empty card"><h2>Task {t.id}: {t.title.en}</h2><p>{t.title.zh}</p><p className="muted">This lesson is still being written. 本课程仍在编写中。</p></div>;
  return <LessonClient lesson={l} task={t} names={serviceNames()} qCount={questions().filter((q) => q.task === task).length} prev={ids[i - 1]} next={ids[i + 1]} video={videoLesson(task)} media={videoMedia(task)} labs={labsFor('exam', task)} siblings={allTasks().map((x) => ({ id: x.id, title: x.title, tag: x.id }))} />;
}
