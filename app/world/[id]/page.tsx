import { notFound } from 'next/navigation';
import RoadmapClient from '@/components/RoadmapClient';
import WorldHeader from '@/components/WorldHeader';
import { blueprint, lessonMetas, outline, qIndex } from '@/lib/content';

export const dynamicParams = false;
export function generateStaticParams() { return ['D1', 'D2', 'D3', 'D4', 'D5', 'D6'].map((id) => ({ id })); }
export default async function World({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const d = blueprint().domains.find((x) => x.id === id);
  if (!d) notFound();
  return (
    <>
      <WorldHeader domain={d} index={qIndex().filter((q) => q.domain === d.id)} />
      <RoadmapClient outline={outline()} lessons={lessonMetas()} index={qIndex()} only={d.id} />
    </>
  );
}
