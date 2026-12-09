import ProgressClient from '@/components/ProgressClient';
import { PageHead } from '@/components/PageHead';
import { outline, qIndex } from '@/lib/content';

export const metadata = { title: 'Progress' };
export default function Page() {
  return (
    <>
      <PageHead eyebrow={{ en: 'Your journey', zh: '你的旅程' }} title={{ en: 'Progress & profile', zh: '进度与个人资料' }} />
      <ProgressClient outline={outline()} index={qIndex()} />
    </>
  );
}
