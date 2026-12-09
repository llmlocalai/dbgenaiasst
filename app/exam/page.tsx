import ExamClient from '@/components/ExamClient';
import { PageHead } from '@/components/PageHead';
import { blueprint, outline, questions, serviceNames } from '@/lib/content';

export const metadata = { title: 'Exam Simulator' };
export default function Exam() {
  return (
    <>
      <PageHead eyebrow={{ en: 'Assessment', zh: '测评' }} title={{ en: 'Exam simulator', zh: '模拟考试' }} />
      <ExamClient questions={questions()} outline={outline()} names={serviceNames()} exam={blueprint().exam} />
    </>
  );
}
