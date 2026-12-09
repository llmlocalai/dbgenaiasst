import HomeClient from '@/components/HomeClient';
import { blueprint, cardIndex, lessonMetas, outline, qIndex } from '@/lib/content';

export default function Home() {
  const bp = blueprint();
  return <HomeClient outline={outline()} lessons={lessonMetas()} index={qIndex()} cards={cardIndex().map((c) => c.id)} exam={bp.exam} />;
}
