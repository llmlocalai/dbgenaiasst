import { notFound } from 'next/navigation';
import LessonClient from '@/components/LessonClient';
import { lesson101, lessons101, serviceNames, video101, videoMedia, labsFor } from '@/lib/content';

export const dynamicParams = false;
export function generateStaticParams() { return lessons101().map((l) => ({ id: l.id })); }
export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params; const l = lesson101(id);
  return { title: l ? `Databricks 101: ${l.title.en}` : 'Databricks 101' };
}
export default async function Lesson101Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const l = lesson101(id); if (!l) notFound();
  const ids = lessons101().map((x) => x.id); const i = ids.indexOf(id);
  return <LessonClient lesson={l} names={serviceNames()} qCount={0} prev={ids[i - 1]} next={ids[i + 1]} video={video101(id)} media={videoMedia(id)} labs={labsFor('101', id)} siblings={lessons101().map((x) => ({ id: x.id, title: x.title }))}
    track={{ base: '/101', label: { en: 'Databricks 101', zh: 'Databricks 入门 101' }, icon: '🧱', color: 'var(--accent)', num: i + 1, total: ids.length }} />;
}
