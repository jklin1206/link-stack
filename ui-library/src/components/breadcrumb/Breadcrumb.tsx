'use client';
import { useLayoutEffect, useRef, useState } from 'react';
import { Icon } from '../../base/Controls';
import { Menu } from '../menu/Menu';
import { Tooltip } from '../tooltip/Tooltip';
import './Breadcrumb.css';

/* What folds first is adapted from Batuhan Karasakal's Skills (MIT). See credits.md. */
type Item = { label: string; href?: string; onPress?: () => void };
export type BreadcrumbProps = {
  /** From the top down. The last one is the page on screen. When space runs out, the middle goes behind a menu. */
  items: Item[];
};

const gap = 24;
const more = 20;
const leastPage = 96;

const sum = (widths: number[]) => widths.reduce((all, width) => all + width + gap, 0);

/** How many levels after the first hide, then the first too. The page above and this page always stay. */
const foldedFor = (widths: number[], space: number) => {
  const page = Math.min(widths.at(-1) ?? 0, leastPage);
  const levels = widths.slice(0, -1);
  const fits = (some: number[]) => sum(some) + page <= space;
  if (levels.length < 2 || fits(levels)) return { from: 0, to: 0 };
  for (let to = 2; to < levels.length; to += 1) {
    if (fits([levels[0]!, more, ...levels.slice(to)])) return { from: 1, to };
  }
  return { from: 0, to: levels.length - 1 };
};

const go = (item: Item) => (item.onPress ? item.onPress() : location.assign(item.href ?? '#'));

export function Breadcrumb({ items }: BreadcrumbProps) {
  const list = useRef<HTMLOListElement>(null);
  const ruler = useRef<HTMLSpanElement>(null);
  const [folded, setFolded] = useState({ from: 0, to: 0 });
  useLayoutEffect(() => {
    const measure = () => {
      const widths = [...ruler.current!.children].map((each) => (each as HTMLElement).offsetWidth);
      const next = foldedFor(widths, list.current!.clientWidth);
      setFolded((now) => (now.from === next.from && now.to === next.to ? now : next));
    };
    measure();
    const sizes = new ResizeObserver(measure);
    sizes.observe(list.current!);
    for (const each of ruler.current!.children) sizes.observe(each);
    return () => sizes.disconnect();
  });
  const hidden = items.slice(folded.from, folded.to);
  return (
    <nav className="part-box part-breadcrumb" aria-label="You are here">
      <span ref={ruler} className="part-ruler" aria-hidden="true">
        {items.map((item, at) => (
          <span key={at}>{item.label}</span>
        ))}
      </span>
      <ol ref={list}>
        {items.map((item, at) => {
          const isHidden = at >= folded.from && at < folded.to;
          if (isHidden && at !== folded.from) return null;
          const isPage = at === items.length - 1;
          return (
            <li key={at} data-page={isPage ? '' : undefined}>
              {at > 0 && <Icon name="right" />}
              {isHidden ? (
                <Menu
                  trigger={
                    <button
                      type="button"
                      aria-label={
                        hidden.length === 1 ? 'Show 1 level' : `Show ${hidden.length} levels`
                      }
                    >
                      <Icon name="more" />
                    </button>
                  }
                  items={hidden.map((each) => ({ label: each.label, onPress: () => go(each) }))}
                />
              ) : isPage ? (
                <Tooltip text={item.label} whenCut>
                  <span aria-current="page">{item.label}</span>
                </Tooltip>
              ) : (
                <a
                  href={item.href ?? '#'}
                  onClick={(event) => {
                    if (!item.onPress || event.metaKey || event.ctrlKey) return;
                    event.preventDefault();
                    item.onPress();
                  }}
                >
                  {item.label}
                </a>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
