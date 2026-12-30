'use client';
import { Fragment, useLayoutEffect, useMemo, useRef, type MouseEvent, type ReactNode } from 'react';
import { Source, type SourceProps } from '../answer/Answer';
import { CodeBlock } from '../code-block/CodeBlock';
import { Icon } from '../../base/Controls';
import { plainText, readMarkdown, type Block, type Inline } from './readMarkdown';
import '../../base/base.css';
import './Markdown.css';

export { plainText };

export type MarkdownProps = {
  /** The Markdown. While `writing`, pass all of it so far, each time the longer text. */
  text: string;
  /** True while more comes. No half-made mark ever shows. */
  writing?: boolean;
  /** `article` has larger headings, for a changelog post or a help page. `small` is 14 px, for a card. */
  variant?: 'chat' | 'article' | 'small';
  /** The source behind `[^id]` in the text. Without one, the mark is left out. */
  source?: (id: string) => SourceProps | undefined;
  /** Opens a link to a page of this app, such as "/orders/6038", without a reload. */
  onLink?: (href: string) => void;
  /** The heading level of "#". The page has the level above. */
  startLevel?: 1 | 2 | 3;
};

const markMore = (el: Element) => {
  el.toggleAttribute('data-before', el.scrollLeft > 1);
  el.toggleAttribute('data-after', el.scrollLeft + el.clientWidth < el.scrollWidth - 1);
};

/** Scrolls sideways, and fades at an edge only while more is behind it. */
function Wide({ children }: { children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = box.current!;
    const sizes = new ResizeObserver(() => markMore(el));
    sizes.observe(el);
    sizes.observe(el.firstElementChild!);
    return () => sizes.disconnect();
  }, []);
  return (
    <div
      ref={box}
      className="part-scroll"
      role="group"
      aria-label="Table"
      // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- The keyboard must reach it to scroll it.
      tabIndex={0}
      onScroll={(event) => markMore(event.currentTarget)}
    >
      {children}
    </div>
  );
}

const amount = /^[-+−]?\s?(?:[$€£¥]\s?)?[\d.,]+\s?(?:%|[KMB]|[$€£¥])?$/;

type Context = {
  source: MarkdownProps['source'] | undefined;
  onLink: MarkdownProps['onLink'] | undefined;
  start: number;
};

function inline(nodes: Inline[], context: Context): ReactNode {
  return nodes.map((node, at) => {
    if (typeof node === 'string') {
      return <Fragment key={at}>{node}</Fragment>;
    }
    switch (node.type) {
      case 'strong':
        return <strong key={at}>{inline(node.children, context)}</strong>;
      case 'em':
        return <em key={at}>{inline(node.children, context)}</em>;
      case 'del':
        return <del key={at}>{inline(node.children, context)}</del>;
      case 'code':
        return <code key={at}>{node.text}</code>;
      case 'break':
        return <br key={at} />;
      case 'source': {
        const found = context.source?.(node.id);
        return found ? <Source key={at} {...found} /> : null;
      }
      case 'link': {
        const isWeb = /^https?:/i.test(node.href);
        return (
          <a
            key={at}
            href={node.href}
            {...(isWeb && { target: '_blank', rel: 'noreferrer noopener' })}
            onClick={(event: MouseEvent) => {
              if (!context.onLink || !node.href.startsWith('/')) return;
              if (event.metaKey || event.ctrlKey || event.shiftKey) return;
              event.preventDefault();
              context.onLink(node.href);
            }}
          >
            {inline(node.children, context)}
          </a>
        );
      }
    }
  });
}

function blocksOf(blocks: Block[], context: Context): ReactNode {
  return blocks.map((block, at) => {
    switch (block.type) {
      case 'paragraph':
        return <p key={at}>{inline(block.children, context)}</p>;
      case 'heading': {
        const Head = `h${Math.min(6, context.start + block.level - 1)}` as 'h2';
        return (
          <Head key={at} data-level={Math.min(3, block.level)}>
            {inline(block.children, context)}
          </Head>
        );
      }
      case 'code':
        return <CodeBlock key={at} title={block.lang || 'Code'} code={block.code} />;
      case 'quote':
        return <blockquote key={at}>{blocksOf(block.blocks, context)}</blockquote>;
      case 'rule':
        return <hr key={at} />;
      case 'list': {
        const List = block.ordered ? 'ol' : 'ul';
        return (
          <List
            key={at}
            data-loose={block.loose ? '' : undefined}
            {...(block.ordered && block.start !== 1 && { start: block.start })}
          >
            {block.items.map((item, index) => (
              <li key={index} data-task={item.checked === undefined ? undefined : ''}>
                {item.checked !== undefined && (
                  <span
                    className="part-check"
                    role="img"
                    aria-label={item.checked ? 'Done' : 'To do'}
                    data-checked={item.checked ? '' : undefined}
                  >
                    {item.checked && <Icon name="check" />}
                  </span>
                )}
                {blocksOf(item.blocks, context)}
              </li>
            ))}
          </List>
        );
      }
      case 'table': {
        const align = block.head.map((_, column) => {
          if (block.align[column]) return block.align[column];
          const filled = block.rows
            .map((row) => textOf(row[column] ?? []))
            .filter((text) => text && text !== '—');
          return filled.length && filled.every((text) => amount.test(text)) ? 'right' : undefined;
        });
        return (
          <Wide key={at}>
            {/* More than three columns do not fit a phone, so each row lists them by name. */}
            <table data-stacks={block.head.length > 3 ? '' : undefined}>
              <thead>
                <tr>
                  {block.head.map((cell, column) => (
                    <th key={column} data-align={align[column]}>
                      {inline(cell, context)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {block.rows.map((row, line) => (
                  <tr key={line}>
                    {row.map((cell, column) => (
                      <td
                        key={column}
                        data-align={align[column]}
                        data-label={textOf(block.head[column] ?? [])}
                      >
                        {inline(cell, context)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </Wide>
        );
      }
    }
  });
}

const textOf = (nodes: Inline[]): string =>
  nodes
    .map((node) =>
      typeof node === 'string'
        ? node
        : 'children' in node
          ? textOf(node.children)
          : 'text' in node
            ? node.text
            : '',
    )
    .join('')
    .trim();

/** An answer or a post, written in Markdown. It never runs HTML. */
export function Markdown({
  text,
  writing = false,
  variant = 'chat',
  source,
  onLink,
  startLevel = 2,
}: MarkdownProps) {
  const blocks = useMemo(() => readMarkdown(text, { open: writing }), [text, writing]);
  return (
    <div className="part-box part-markdown" data-variant={variant} aria-busy={writing || undefined}>
      {blocksOf(blocks, { source, onLink, start: startLevel })}
    </div>
  );
}
