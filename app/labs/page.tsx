import LabsClient from '@/components/LabsClient';
import { PageHead } from '@/components/PageHead';
import { labMetas, lessons, lessons101, serviceNames } from '@/lib/content';
import type { Diagram } from '@/lib/types';
import journey from '@/content/labs-journey.json';

export const metadata = { title: 'Hands-on labs' };
export default function LabsPage() {
  const cols101 = lessons101().map((l, i) => ({ id: l.id, short: `L${i + 1}`, title: l.title }));
  const colsExam = lessons().map((l) => ({ id: l.id, short: l.id, title: l.title }));
  return (
    <>
      <PageHead eyebrow={{ en: 'Hands-on labs · from the Academy course notebooks', zh: '动手实验室 · 源自 Academy 课程笔记本' }}
        title={{ en: 'Learn it by running it', zh: '在动手运行中学会' }}
        sub={{ en: 'Sixteen worked labs rebuilt from the four Databricks Academy agent courses: what to run, what you should see, why it matters and what goes wrong, then exercises with hints and solutions. Every lab links back to the Databricks 101 lessons that explain the workspace features it uses and to the exam lessons it practises.', zh: '十六个完整实验，改编自四门 Databricks Academy 智能体课程：要运行什么、应该看到什么、为什么重要、会出什么错，然后是带提示和答案的练习。每个实验都链接回讲解其所用工作区功能的 Databricks 入门 101 课程，以及它所练习的考试课程。' }} />
      <LabsClient labs={labMetas()} cols101={cols101} colsExam={colsExam} journey={journey as unknown as Diagram} names={serviceNames()} />
    </>
  );
}
