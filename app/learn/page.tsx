import RoadmapClient from '@/components/RoadmapClient';
import { PageHead } from '@/components/PageHead';
import { lessonMetas, outline, qIndex } from '@/lib/content';

export const metadata = { title: 'Learn' };
export default function Learn() {
  return (
    <>
      <PageHead eyebrow={{ en: 'Curriculum', zh: '课程体系' }} title={{ en: 'Complete GenAI Engineer Associate curriculum', zh: '完整的生成式 AI 工程师助理级课程' }} sub={{ en: 'One deep lesson per group of official objectives, each with sections mapped to the exam-guide skills, a process map, comparisons, traps, a worked scenario, a two-voice audio lesson, flashcards, knowledge checks, and a matching game.', zh: '每组官方目标一节深度课程：小节对应考试指南技能，并配有架构图、对比表、常见陷阱、实战场景、双人对话音频课、抽认卡、知识检查和配对游戏。' }} />
      <RoadmapClient outline={outline()} lessons={lessonMetas()} index={qIndex()} />
    </>
  );
}
