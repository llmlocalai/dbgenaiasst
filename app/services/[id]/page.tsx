import Link from 'next/link';
import { notFound } from 'next/navigation';
import { PageHead } from '@/components/PageHead';
import { ServiceBody } from '@/components/ServiceBody';
import { glossary, lessons, questions, serviceIds, serviceNames, services } from '@/lib/content';

export const dynamicParams = false;
export function generateStaticParams() { return serviceIds().map(([id]) => ({ id })); }
export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) { const { id } = await params; return { title: serviceNames()[id] ?? id }; }

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const base = serviceIds().find((x) => x[0] === id); if (!base) notFound();
  const svc = services().find((s) => s.id === id) ?? null;
  const names = serviceNames();
  const ls = lessons().filter((l) => l.services.includes(id)).map((l) => ({ id: l.id, title: l.title }));
  const qn = questions().filter((q) => q.services.includes(id)).length;
  const terms = glossary().filter((t) => t.services.includes(id)).map((t) => ({ id: t.id, term: t.term }));
  return (
    <>
      <div className="small" style={{ marginBottom: 8 }}><Link href="/services/">← Services · 服务</Link></div>
      <PageHead eyebrow={{ en: base[2], zh: base[2] }} title={{ en: svc?.name ?? base[1], zh: svc?.zh ? `${svc.name} · ${svc.zh}` : base[1] }} />
      <ServiceBody svc={svc} id={id} names={names} lessons={ls} qCount={qn} terms={terms} />
    </>
  );
}
