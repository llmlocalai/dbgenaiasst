import Db101Client from '@/components/Db101Client';
import { PageHead } from '@/components/PageHead';
import { finder101, lessons101 } from '@/lib/content';

export const metadata = { title: 'Databricks 101' };
export default function Db101() {
  const ls = lessons101().map((l) => ({ id: l.id, title: l.title, summary: l.summary, sections: l.sections.length }));
  return (
    <>
      <PageHead eyebrow={{ en: 'Databricks 101 · platform orientation', zh: 'Databricks 入门 101 · 平台导览' }}
        title={{ en: 'Databricks, finally making sense', zh: '把 Databricks 真正弄明白' }}
        sub={{ en: 'Every item in the workspace sidebar and the app switcher: what it is, why it exists, how it connects to the next one, which features overlap, and what each was called before. Ten bilingual lessons with process maps, narrated video and two-voice audio.', zh: '工作区侧边栏和应用切换器中的每一项：它是什么、为什么存在、如何与下一项衔接、哪些功能相互重叠，以及它以前叫什么。十节双语课程，配有流程图、讲解视频和双人对话音频。' }} />
      <Db101Client lessons={ls} finder={finder101()} />
    </>
  );
}
