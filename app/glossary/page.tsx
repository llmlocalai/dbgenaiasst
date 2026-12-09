import GlossaryClient from '@/components/GlossaryClient';
import { PageHead } from '@/components/PageHead';
import { glossary, serviceNames } from '@/lib/content';

export const metadata = { title: 'Glossary' };
export default function Page() {
  const g = glossary();
  return (
    <>
      <PageHead eyebrow={{ en: 'Reference', zh: '参考' }} title={{ en: 'Bilingual glossary', zh: '双语术语表' }} sub={{ en: `${g.length} generative AI and Databricks terms with English and Simplified Chinese definitions, linked to services and lessons.`, zh: `${g.length} 个生成式 AI 与 Databricks 术语，提供中英文定义，并链接到相关服务与课程。` }} />
      <GlossaryClient terms={g} names={serviceNames()} />
    </>
  );
}
