import type { ReactNode } from 'react';

// Lightweight renderer for the small subset of markdown the assistant uses:
// paragraphs, bullet/numbered lists, and **bold**. Headings are flattened to a
// bold line, and horizontal rules / table separators are dropped, so stray
// markdown never shows up as raw symbols.

type Block =
  | { kind: 'p'; lines: string[] }
  | { kind: 'ul'; items: string[] }
  | { kind: 'ol'; items: string[] }
  | { kind: 'heading'; text: string };

const RULE = /^\s*([-*_])(\s*\1){2,}\s*$/;
const TABLE_SEPARATOR = /^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?\s*$/;
const HEADING = /^\s*#{1,6}\s+(.*)$/;
const BULLET = /^\s*[-*•]\s+(.*)$/;
const NUMBERED = /^\s*\d+[.)]\s+(.*)$/;

function parseBlocks(text: string): Block[] {
  const blocks: Block[] = [];
  const last = () => blocks[blocks.length - 1];

  for (const raw of text.split('\n')) {
    const line = raw.trimEnd();

    if (!line.trim()) {
      // Blank line ends a paragraph; lists may continue across a single blank.
      if (last()?.kind === 'p') blocks.push({ kind: 'p', lines: [] });
      continue;
    }
    if (RULE.test(line) || TABLE_SEPARATOR.test(line) || /^\s*[-*•]\s*$/.test(line)) continue;

    const heading = line.match(HEADING);
    if (heading) {
      blocks.push({ kind: 'heading', text: heading[1] });
      continue;
    }

    const bullet = line.match(BULLET);
    if (bullet) {
      const prev = last();
      if (prev?.kind === 'ul') prev.items.push(bullet[1]);
      else blocks.push({ kind: 'ul', items: [bullet[1]] });
      continue;
    }

    const numbered = line.match(NUMBERED);
    if (numbered) {
      const prev = last();
      if (prev?.kind === 'ol') prev.items.push(numbered[1]);
      else blocks.push({ kind: 'ol', items: [numbered[1]] });
      continue;
    }

    // Table rows: flatten cells into a single readable line.
    const content = line.trim().startsWith('|')
      ? line.split('|').map((c) => c.trim()).filter(Boolean).join(' · ')
      : line;

    const prev = last();
    if (prev?.kind === 'p') prev.lines.push(content);
    else blocks.push({ kind: 'p', lines: [content] });
  }

  return blocks.filter((b) => b.kind !== 'p' || b.lines.length > 0);
}

function renderInline(text: string): ReactNode[] {
  // Split on **bold** spans; strip any leftover emphasis/code markers.
  const clean = (s: string) => s.replace(/[*`]/g, '').replace(/(^|\s)_(\S.*?)_(?=\s|$|[.,!?])/g, '$1$2');
  return text.split(/\*\*(.+?)\*\*/g).map((part, i) =>
    i % 2 === 1 ? (
      <strong key={i} className="font-bold text-cream">
        {clean(part)}
      </strong>
    ) : (
      clean(part)
    )
  );
}

export default function MessageContent({ text, cursor }: { text: string; cursor?: ReactNode }) {
  const blocks = parseBlocks(text);

  return (
    <div className="space-y-2">
      {blocks.map((block, i) => {
        const isLast = i === blocks.length - 1;
        const tail = isLast ? cursor : null;

        switch (block.kind) {
          case 'heading':
            return (
              <p key={i} className="font-bold">
                {renderInline(block.text)}
                {tail}
              </p>
            );
          case 'p':
            return (
              <p key={i}>
                {block.lines.map((l, j) => (
                  <span key={j}>
                    {j > 0 && <br />}
                    {renderInline(l)}
                  </span>
                ))}
                {tail}
              </p>
            );
          case 'ul':
          case 'ol': {
            const Tag = block.kind;
            return (
              <Tag key={i} className="space-y-1">
                {block.items.map((item, j) => (
                  <li key={j} className="flex gap-2">
                    {block.kind === 'ul' ? (
                      <span aria-hidden className="mt-[0.55em] w-1.5 h-1.5 shrink-0 rounded-full bg-coral" />
                    ) : (
                      <span aria-hidden className="shrink-0 font-bold text-coral tabular-nums">
                        {j + 1}.
                      </span>
                    )}
                    <span>
                      {renderInline(item)}
                      {isLast && j === block.items.length - 1 && tail}
                    </span>
                  </li>
                ))}
              </Tag>
            );
          }
        }
      })}
      {blocks.length === 0 && cursor}
    </div>
  );
}
