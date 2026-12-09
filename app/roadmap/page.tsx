import RoadmapClient from '@/components/RoadmapClient';
import { lessonMetas, outline, qIndex } from '@/lib/content';
import { PageHead } from '@/components/PageHead';

export const metadata = { title: 'Roadmap' };
export default function Roadmap() {
  return (
    <>
      <PageHead eyebrow={{ en: 'Certification journey', zh: '认证之旅' }} title={{ en: 'Your GenAI Engineer roadmap', zh: '你的生成式 AI 工程师学习路线图' }} sub={{ en: 'Eighteen lessons across six worlds, in the order of the official exam guide. A lesson is mastered when you have read most of its lesson and answer at least 75% of 5+ of its questions correctly.', zh: '六个世界共 18 节课程，顺序与官方考试指南一致。读完课程的大部分内容并在 5 道以上该任务题目中答对至少 75%，即视为掌握。' }} />
      <RoadmapClient outline={outline()} lessons={lessonMetas()} index={qIndex()} />
    </>
  );
}
