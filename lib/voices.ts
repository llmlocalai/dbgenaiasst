// Browser speech voices, used only when a lesson has no pre-recorded MP3.
// Chinese is Mandarin (Mainland) only, never Cantonese (zh-HK, yue) or Taiwanese Mandarin (zh-TW),
// ranked so the best-rated natural female voice (for example Microsoft Xiaoxiao) comes first.
const NATURAL = /natural|neural|online|google|premium|enhanced/i;
const ZH_FEMALE = ['xiaoxiao', 'xiaoyi', 'xiaohan', 'xiaomo', 'xiaochen', 'xiaoshuang', 'xiaoxuan', 'xiaorui', 'xiaoyan', '普通话', 'mandarin', 'tingting', 'meijia', 'lili', 'yaoyao', 'huihui'];
const ZH_MALE = /yun|kangkang|male(?!.*female)|男/i;

export const isMandarin = (v: SpeechSynthesisVoice) => {
  const l = v.lang.toLowerCase().replace('_', '-');
  if (/hk|yue|tw|mo\b|cantonese|粤|台/.test(`${l} ${v.name.toLowerCase()}`)) return false;
  return l === 'zh-cn' || l.startsWith('zh-cn') || l.startsWith('cmn') || l === 'zh' || l.startsWith('zh-hans') || l.startsWith('zh-sg');
};

export function voicesFor(lang: 'en' | 'zh'): SpeechSynthesisVoice[] {
  if (typeof speechSynthesis === 'undefined') return [];
  const all = speechSynthesis.getVoices();
  if (lang === 'en') {
    const rank = (n: string) => (NATURAL.test(n) ? 0 : 1);
    return all.filter((v) => v.lang.toLowerCase().startsWith('en')).sort((a, b) => rank(a.name) - rank(b.name));
  }
  const rank = (v: SpeechSynthesisVoice) => {
    const n = v.name.toLowerCase(); const i = ZH_FEMALE.findIndex((k) => n.includes(k));
    return (i < 0 ? 50 : i) + (NATURAL.test(n) ? 0 : 20) + (ZH_MALE.test(n) ? 100 : 0);
  };
  return all.filter(isMandarin).sort((a, b) => rank(a) - rank(b));
}
