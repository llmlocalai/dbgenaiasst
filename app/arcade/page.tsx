import ArcadeClient from '@/components/ArcadeClient';
import { PageHead } from '@/components/PageHead';
import { lessons, services } from '@/lib/content';

export const metadata = { title: 'Arcade' };
export default function Page() {
  const pairs = lessons().flatMap((l) => l.match.map((m) => ({ ...m, task: l.id })));
  const sprint = services().filter((s) => s.useWhen?.en).map((s) => ({ id: s.id, name: s.name, category: s.category, clue: s.useWhen }));
  return (
    <>
      <PageHead eyebrow={{ en: 'Train', zh: '训练' }} title={{ en: 'Arcade', zh: '游戏厅' }} sub={{ en: 'Short, fast games that build recall of services and concepts. Great for a 5-minute break.', zh: '短小快速的游戏，强化对服务与概念的记忆，适合 5 分钟碎片时间。' }} />
      <ArcadeClient pairs={pairs} sprint={sprint} />
    </>
  );
}
