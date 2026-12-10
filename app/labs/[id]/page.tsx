import { notFound } from 'next/navigation';
import LabClient from '@/components/LabClient';
import { lab, labAcademy, labMetas, labs, linkTitles, serviceNames } from '@/lib/content';
import { notebookHref } from '@/lib/course';

export const dynamicParams = false;
export function generateStaticParams() { return labs().map((l) => ({ id: l.id })); }
export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params; const l = lab(id);
  return { title: l ? `Lab: ${l.title.en}` : 'Hands-on lab' };
}
export default async function LabPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const l = lab(id); if (!l) notFound();
  const ids = labs().map((x) => x.id); const i = ids.indexOf(id);
  return <LabClient lab={l} titles={linkTitles()} names={serviceNames()} prev={ids[i - 1]} next={ids[i + 1]} num={i + 1} total={ids.length} academy={labAcademy(l)} siblings={labMetas().map((x) => ({ id: x.id, title: x.title }))} originals={l.course.notebooks.map((n) => ({ name: n, href: notebookHref(l.course.id, n) }))} />;
}
