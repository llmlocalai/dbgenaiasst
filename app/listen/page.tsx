import ListenClient from '@/components/ListenClient';
import { PageHead } from '@/components/PageHead';
import { lessons } from '@/lib/content';

export const metadata = { title: 'Audio lessons' };
export default function Page() {
  const eps = lessons().filter((l) => l.podcast.length).map((l) => ({ id: l.id, title: l.title, lines: l.podcast }));
  return (
    <>
      <PageHead eyebrow={{ en: 'Study on the go', zh: '随时随地学习' }} title={{ en: 'Audio lessons', zh: '音频课程' }} sub={{ en: 'A two-host conversation for every task, in English, Chinese, or English then Chinese. Recorded with natural neural voices (Mandarin: Xiaoxiao, female). Your position is remembered, and every episode can be downloaded as MP3.', zh: '每个任务都有一段双人对话，可选英文、中文或中英对照。采用自然神经语音录制（普通话：晓晓，女声）。会记住播放位置，每集均可下载 MP3。' }} />
      <ListenClient eps={eps} />
    </>
  );
}
