import ReviewClient from '@/components/ReviewClient';
import { PageHead } from '@/components/PageHead';
import { lessons } from '@/lib/content';

export const metadata = { title: 'Flashcards' };
export default function Page() {
  const cards = lessons().flatMap((l) => l.flashcards.map((c) => ({ ...c, task: l.id })));
  return (
    <>
      <PageHead eyebrow={{ en: 'Retention', zh: '记忆巩固' }} title={{ en: 'Spaced-repetition flashcards', zh: '间隔重复抽认卡' }} sub={{ en: 'Every lesson contributes cards. Due cards come first, then a capped number of new ones.', zh: '每节课都提供抽认卡。先复习到期卡片，再学习限定数量的新卡。' }} />
      <ReviewClient cards={cards} />
    </>
  );
}
