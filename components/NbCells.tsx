'use client';
// Cells of one original course notebook, in English, Chinese, or both side by side (one-to-one by cell).
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useLang } from '@/lib/i18n';
import { CodeBlock } from './LabBits';

export type NbCell = { t: 'md' | 'code'; lang?: string; src: string; zh?: string; htmlEn?: string; htmlZh?: string; title?: string; out?: string; live?: boolean };

// The course's interactive diagrams: a sandboxed frame (scripts only, no same-origin access) sized to its content.
function Frame({ doc, id }: { doc: string; id: string }) {
  const [h, setH] = useState(420);
  useEffect(() => {
    const on = (e: MessageEvent) => { const d = e.data as { nbFrame?: string; h?: number }; if (d?.nbFrame === id && d.h) setH(Math.min(Math.max(d.h + 8, 120), 4000)); };
    window.addEventListener('message', on); return () => window.removeEventListener('message', on);
  }, [id]);
  return <iframe className="nb-frame" sandbox="allow-scripts allow-popups" allow="clipboard-write" srcDoc={doc} style={{ height: h }} title="Interactive course diagram" />;
}
// Cells that carry the course's own raw HTML (inline SVG diagrams, styled divs) can be unbalanced once markdown wraps
// them in paragraphs. Parsed as part of the whole page, a stray tag would swallow the following cells and break hydration,
// so those cells are inserted on the client, where the browser contains the fragment inside its own box.
const RAW = /<(svg|div|table|details|style|section|figure|pre)[\s>]/i;
function RawHtml({ html, lang }: { html: string; lang: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => { if (ref.current) ref.current.innerHTML = html; }, [html]);
  return <div ref={ref} className="nb-md prose" lang={lang} />;
}
const Md = ({ html, live, id, lang }: { html: string; live?: boolean; id: string; lang: string }) =>
  live ? <Frame doc={html} id={id} /> : RAW.test(html) ? <RawHtml html={html} lang={lang} /> : <div className="nb-md prose" lang={lang} dangerouslySetInnerHTML={{ __html: html }} />;

export default function NbCells({ cells }: { cells: NbCell[] }) {
  const lang = useLang();
  return (
    <>
      {cells.map((c, n) => (
        <section key={n} id={`c${n}`} className={`nb-cell ${c.t === 'md' ? 'nb-md-cell' : 'nb-code-cell'}`}>
          <div className="nb-gutter tiny muted">[{n + 1}]</div>
          <div style={{ minWidth: 0 }}>
            {c.title && <div className="tiny" style={{ fontWeight: 700, marginBottom: 4 }}>{c.title}</div>}
            {c.t === 'md'
              ? lang === 'both' && c.htmlZh
                ? c.live
                  ? <div className="col" style={{ gap: 8 }}><Md html={c.htmlEn ?? ''} live id={`${n}-en`} lang="en" /><Md html={c.htmlZh} live id={`${n}-zh`} lang="zh-CN" /></div>
                  : <div className="bi-cols"><Md html={c.htmlEn ?? ''} id={`${n}-en`} lang="en" /><Md html={c.htmlZh} id={`${n}-zh`} lang="zh-CN" /></div>
                : lang === 'zh' && c.htmlZh ? <Md html={c.htmlZh} live={c.live} id={`${n}-zh`} lang="zh-CN" /> : <Md html={c.htmlEn ?? ''} live={c.live} id={`${n}-en`} lang="en" />
              : <CodeBlock code={c.zh ? { en: c.src, zh: c.zh } : c.src} lang={c.lang} label={c.lang === 'run' ? { en: '%run (setup notebook)', zh: '%run（初始化笔记本）' } : undefined} />}
            {c.out && <div style={{ marginTop: 6 }}><CodeBlock code={c.out} lang="text" label={{ en: 'Output (from your run)', zh: '输出（来自你的运行）' }} /></div>}
          </div>
        </section>
      ))}
    </>
  );
}
