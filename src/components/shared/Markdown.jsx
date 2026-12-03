import { safeUrl } from '@/lib/cms/content';
import { cn } from '@/lib/utils';

/**
 * A small, safe Markdown renderer for blog posts.
 *
 * It builds React elements directly — raw HTML in the source is shown as text,
 * never injected — and only http(s)/mailto links and http(s)/uploaded images
 * are rendered. Supports: headings, paragraphs, **bold**, *italic*, `code`,
 * fenced code blocks, links, images, lists (- / 1.), > quotes and --- rules.
 */

const imageUrl = (v) => (typeof v === 'string' && v.startsWith('data:image/') ? v : safeUrl(v));

/* ---------------------------------------------------------------- inline */

const INLINE = /(`[^`\n]+`)|(!\[[^\]]*\]\([^)\s]+\))|(\[[^\]]+\]\([^)\s]+\))|(\*\*[^*\n]+\*\*)|(\*[^*\n]+\*|(?<!\w)_[^_\n]+_(?!\w))/g;

function inline(text, keyBase = 'i') {
  const out = [];
  let last = 0;
  let n = 0;
  for (const m of text.matchAll(INLINE)) {
    if (m.index > last) out.push(text.slice(last, m.index));
    const token = m[0];
    const key = `${keyBase}-${n++}`;
    if (m[1]) {
      out.push(
        <code key={key} className="rounded bg-white/[0.08] px-1.5 py-0.5 font-mono text-[0.86em] text-cyan">
          {token.slice(1, -1)}
        </code>,
      );
    } else if (m[2]) {
      const [, alt, src] = token.match(/^!\[([^\]]*)\]\(([^)\s]+)\)$/);
      const url = imageUrl(src);
      out.push(
        url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img key={key} src={url} alt={alt} loading="lazy" className="my-4 max-h-[420px] w-full rounded-xl border border-line object-contain" />
        ) : (
          alt
        ),
      );
    } else if (m[3]) {
      const [, label, href] = token.match(/^\[([^\]]+)\]\(([^)\s]+)\)$/);
      const url = safeUrl(href);
      out.push(
        url ? (
          <a
            key={key}
            href={url}
            target={url.startsWith('mailto:') ? undefined : '_blank'}
            rel="noopener noreferrer nofollow"
            className="text-electric underline decoration-electric/40 underline-offset-2 hover:decoration-electric"
          >
            {inline(label, key)}
          </a>
        ) : (
          label
        ),
      );
    } else if (m[4]) {
      out.push(
        <strong key={key} className="font-semibold text-ink">
          {inline(token.slice(2, -2), key)}
        </strong>,
      );
    } else if (m[5]) {
      out.push(<em key={key}>{inline(token.slice(1, -1), key)}</em>);
    }
    last = m.index + token.length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

/* ----------------------------------------------------------------- blocks */

function parse(source) {
  const lines = source.replace(/\r\n?/g, '\n').split('\n');
  const blocks = [];
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    if (!line.trim()) {
      i++;
      continue;
    }
    const fence = line.match(/^```\s*([\w-]*)\s*$/);
    if (fence) {
      const code = [];
      i++;
      while (i < lines.length && !/^```\s*$/.test(lines[i])) code.push(lines[i++]);
      i++;
      blocks.push({ type: 'code', lang: fence[1], text: code.join('\n') });
      continue;
    }
    const heading = line.match(/^(#{1,4})\s+(.*)$/);
    if (heading) {
      blocks.push({ type: 'heading', level: heading[1].length, text: heading[2].trim() });
      i++;
      continue;
    }
    if (/^(-{3,}|\*{3,})\s*$/.test(line)) {
      blocks.push({ type: 'rule' });
      i++;
      continue;
    }
    if (/^>\s?/.test(line)) {
      const quote = [];
      while (i < lines.length && /^>\s?/.test(lines[i])) quote.push(lines[i++].replace(/^>\s?/, ''));
      blocks.push({ type: 'quote', text: quote.join(' ') });
      continue;
    }
    const bullet = /^\s*[-*+]\s+/;
    const numbered = /^\s*\d+[.)]\s+/;
    if (bullet.test(line) || numbered.test(line)) {
      const ordered = numbered.test(line);
      const re = ordered ? numbered : bullet;
      const items = [];
      while (i < lines.length && re.test(lines[i])) {
        let item = lines[i++].replace(re, '');
        // indented continuation lines belong to the item
        while (i < lines.length && /^\s{2,}\S/.test(lines[i]) && !bullet.test(lines[i]) && !numbered.test(lines[i])) {
          item += ` ${lines[i++].trim()}`;
        }
        items.push(item);
      }
      blocks.push({ type: 'list', ordered, items });
      continue;
    }
    const para = [];
    while (
      i < lines.length &&
      lines[i].trim() &&
      !/^(```|#{1,4}\s|>\s?|(-{3,}|\*{3,})\s*$)/.test(lines[i]) &&
      !bullet.test(lines[i]) &&
      !numbered.test(lines[i])
    ) {
      para.push(lines[i++].trim());
    }
    blocks.push({ type: 'paragraph', text: para.join(' ') });
  }
  return blocks;
}

const HEADINGS = {
  1: 'mt-8 mb-3 text-2xl font-semibold tracking-tight text-ink',
  2: 'mt-8 mb-3 text-xl font-semibold tracking-tight text-ink',
  3: 'mt-6 mb-2 text-lg font-semibold text-ink',
  4: 'mt-5 mb-2 text-base font-semibold text-ink',
};

export default function Markdown({ source, className }) {
  const blocks = parse(typeof source === 'string' ? source : '');
  return (
    <div className={cn('text-[15px] leading-7 text-ink/85 [&>*:first-child]:mt-0', className)}>
      {blocks.map((b, i) => {
        const key = `b${i}`;
        switch (b.type) {
          case 'heading': {
            const Tag = `h${Math.min(b.level + 1, 5)}`;
            return (
              <Tag key={key} className={HEADINGS[b.level]}>
                {inline(b.text, key)}
              </Tag>
            );
          }
          case 'code':
            return (
              <pre key={key} className="my-4 overflow-x-auto rounded-xl border border-line bg-void/80 p-4 font-mono text-[13px] leading-6 text-ink/90 scrollbar-thin">
                <code>{b.text}</code>
              </pre>
            );
          case 'quote':
            return (
              <blockquote key={key} className="my-4 border-l-2 border-electric/50 pl-4 text-ink/75 italic">
                {inline(b.text, key)}
              </blockquote>
            );
          case 'rule':
            return <hr key={key} className="my-8 border-line" />;
          case 'list': {
            const Tag = b.ordered ? 'ol' : 'ul';
            return (
              <Tag key={key} className={cn('my-4 space-y-1.5 pl-6', b.ordered ? 'list-decimal' : 'list-disc', 'marker:text-electric/70')}>
                {b.items.map((item, j) => (
                  <li key={j}>{inline(item, `${key}-${j}`)}</li>
                ))}
              </Tag>
            );
          }
          default:
            return (
              <p key={key} className="my-4">
                {inline(b.text, key)}
              </p>
            );
        }
      })}
    </div>
  );
}
