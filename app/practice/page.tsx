import PracticeClient from '@/components/PracticeClient';
import { PageHead } from '@/components/PageHead';
import { outline, questions, serviceNames } from '@/lib/content';

export const metadata = { title: 'Practice' };
export default function Practice() {
  return (
    <>
      <PageHead eyebrow={{ en: 'Scenario training', zh: '场景训练' }} title={{ en: 'Practice arena', zh: '练习场' }} sub={{ en: 'Original professional-level scenarios. Every option is explained, every question maps to official skills and cites its sources. Exposure is tracked so you keep meeting new material.', zh: '原创专业级场景题。每个选项都有解析，每道题都对应官方技能并注明来源。系统会记录做题情况，确保你不断接触新内容。' }} />
      <PracticeClient questions={questions()} outline={outline()} names={serviceNames()} />
    </>
  );
}
