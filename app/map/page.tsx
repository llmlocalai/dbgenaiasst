import MapClient from '@/components/MapClient';
import { PageHead } from '@/components/PageHead';
import { blueprint, lessons, qIndex, serviceNames } from '@/lib/content';

export const metadata = { title: 'Knowledge Map' };
export default function Page() {
  const taskServices = Object.fromEntries(lessons().map((l) => [l.id, l.services]));
  return (
    <>
      <PageHead eyebrow={{ en: 'Visual learning', zh: '可视化学习' }} title={{ en: 'Knowledge map', zh: '知识图谱' }} sub={{ en: 'All 6 exam sections, 18 lessons, and 56 official objectives on one canvas. Turn on features to see which Databricks features each lesson relies on.', zh: '6 个考试部分、18 节课程和 56 项官方目标尽在一张画布。开启“显示功能”可查看每节课依赖的 Databricks 功能。' }} />
      <MapClient domains={blueprint().domains} taskServices={taskServices} names={serviceNames()} index={qIndex()} />
    </>
  );
}
