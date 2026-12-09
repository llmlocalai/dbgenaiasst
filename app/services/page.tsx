import ServicesClient, { type SvcCard } from '@/components/ServicesClient';
import { PageHead } from '@/components/PageHead';
import { lessons, serviceIds, services } from '@/lib/content';

export const metadata = { title: 'Service encyclopedia' };
export default function Page() {
  const full = new Map(services().map((s) => [s.id, s]));
  const used: Record<string, string[]> = {};
  for (const l of lessons()) for (const s of l.services) (used[s] ??= []).push(l.id);
  const list: SvcCard[] = serviceIds().map(([id, name, category]) => {
    const s = full.get(id);
    return { id, name: s?.name ?? name, zh: s?.zh ?? '', category: s?.category ?? category, summary: s?.summary ?? null, tasks: [...new Set([...(s?.tasks ?? []), ...(used[id] ?? [])])].sort(), written: !!s };
  }).sort((a, b) => b.tasks.length - a.tasks.length || a.name.localeCompare(b.name));
  return (
    <>
      <PageHead eyebrow={{ en: 'Reference', zh: '参考' }} title={{ en: 'Feature encyclopedia', zh: '功能百科' }} sub={{ en: 'Every in-scope Databricks feature and library, with old and new product names, what it does, when to choose it, its limits, and how the exam tends to test it. Sorted by how many lessons rely on it.', zh: '考试范围内的所有 Databricks 功能与库：新旧产品名称、作用、适用场景、限制以及考试中的常见考法。按依赖它的课程数量排序。' }} />
      <ServicesClient list={list} />
    </>
  );
}
