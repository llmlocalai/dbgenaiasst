import TutorClient from '@/components/TutorClient';
import { PageHead } from '@/components/PageHead';
import { outline, qIndex } from '@/lib/content';

export const metadata = { title: 'AI tutor' };
export default function Page() {
  return (
    <>
      <PageHead eyebrow={{ en: 'Study', zh: '学习' }} title={{ en: 'AI tutor', zh: 'AI 导师' }} sub={{ en: 'A Socratic coach grounded in this course. Choose a teaching style and depth, focus on a task, or let it work on your weakest areas.', zh: '基于本课程内容的苏格拉底式教练。选择教学方式和深度、聚焦某个任务，或让它针对你的薄弱环节辅导。' }} />
      <TutorClient outline={outline()} index={qIndex()} />
    </>
  );
}
