import type { ReactNode } from "react";

/** Minimal safe markdown: # headings, - lists, 1. lists, **bold**, paragraphs. No HTML injection. */
function inline(text: string): ReactNode[] {
  return text.split(/(\*\*[^*]+\*\*)/g).map((p, i) => (p.startsWith("**") && p.endsWith("**") ? <strong key={i}>{p.slice(2, -2)}</strong> : p));
}

export function Markdown({ source }: { source: string | null | undefined }) {
  if (!source) return null;
  const blocks: ReactNode[] = [];
  let list: { ordered: boolean; items: string[] } | null = null;
  let para: string[] = [];
  const flushPara = () => { if (para.length) { blocks.push(<p key={blocks.length}>{inline(para.join(" "))}</p>); para = []; } };
  const flushList = () => {
    if (!list) return;
    const items = list.items.map((it, i) => <li key={i}>{inline(it)}</li>);
    blocks.push(list.ordered ? <ol key={blocks.length} className="list-decimal ps-6 space-y-1">{items}</ol> : <ul key={blocks.length} className="list-disc ps-6 space-y-1 marker:text-primary">{items}</ul>);
    list = null;
  };
  for (const raw of source.split("\n")) {
    const line = raw.trim();
    const h = /^(#{1,3})\s+(.*)$/.exec(line);
    const ul = /^[-*]\s+(.*)$/.exec(line);
    const ol = /^\d+[.)]\s+(.*)$/.exec(line);
    if (!line) { flushPara(); flushList(); continue; }
    if (h) {
      flushPara(); flushList();
      const lvl = h[1]?.length ?? 1; const txt = h[2] ?? "";
      blocks.push(lvl === 1 ? <h3 key={blocks.length} className="text-2xl font-bold mt-6">{inline(txt)}</h3> : <h4 key={blocks.length} className="text-xl font-bold mt-5">{inline(txt)}</h4>);
    } else if (ul || ol) {
      flushPara();
      const ordered = !!ol; const txt = (ul?.[1] ?? ol?.[1]) ?? "";
      if (!list || list.ordered !== ordered) { flushList(); list = { ordered, items: [] }; }
      list.items.push(txt);
    } else { flushList(); para.push(line); }
  }
  flushPara(); flushList();
  return <div className="space-y-4 leading-relaxed">{blocks}</div>;
}
