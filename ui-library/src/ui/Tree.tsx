'use client';
import { useRef, useState, type KeyboardEvent } from 'react';
import { Icon } from './Controls';
import type { IconName } from './icons';
import './keyboard';
import './Tree.css';

export type TreeNode = {
  id: string;
  label: string;
  icon?: IconName;
  children?: TreeNode[];
};

export type TreeProps = {
  label: string;
  nodes: TreeNode[];
  current?: string | undefined;
  onOpen: (id: string) => void;
  /** The branches that are open at the start. */
  openAtStart?: string[];
};

export function Tree({ label, nodes, current, onOpen, openAtStart = [] }: TreeProps) {
  const [open, setOpen] = useState<readonly string[]>(openAtStart);
  const [active, setActive] = useState(current ?? nodes[0]?.id);
  const root = useRef<HTMLDivElement>(null);
  const flat = (from: TreeNode[], depth: number, parent?: string): Row[] =>
    from.flatMap((node) => [
      { node, depth, parent },
      ...(node.children && open.includes(node.id) ? flat(node.children, depth + 1, node.id) : []),
    ]);
  type Row = { node: TreeNode; depth: number; parent: string | undefined };
  const rows = flat(nodes, 1);
  const tabStop = rows.some(({ node }) => node.id === active) ? active : rows[0]?.node.id;

  const toggle = (id: string) =>
    setOpen((ids) => (ids.includes(id) ? ids.filter((other) => other !== id) : [...ids, id]));
  const focus = (id: string | undefined) => {
    if (id === undefined) return;
    setActive(id);
    root.current?.querySelector<HTMLElement>(`[data-id="${CSS.escape(id)}"]`)?.focus();
  };
  const press = (event: KeyboardEvent, { node, parent }: Row, at: number) => {
    const isOpen = open.includes(node.id);
    const keys: Record<string, () => void> = {
      ArrowDown: () => focus(rows[at + 1]?.node.id),
      ArrowUp: () => focus(rows[at - 1]?.node.id),
      Home: () => focus(rows[0]?.node.id),
      End: () => focus(rows.at(-1)?.node.id),
      ArrowRight: () => {
        if (node.children && !isOpen) toggle(node.id);
        else if (node.children) focus(node.children[0]?.id);
      },
      ArrowLeft: () => (node.children && isOpen ? toggle(node.id) : focus(parent)),
      Enter: () => (node.children ? toggle(node.id) : onOpen(node.id)),
      ' ': () => (node.children ? toggle(node.id) : onOpen(node.id)),
    };
    if (!keys[event.key]) return;
    event.preventDefault();
    keys[event.key]!();
  };

  return (
    <div ref={root} className="part-box part-tree" role="tree" aria-label={label}>
      {rows.map((row, at) => {
        const { node, depth } = row;
        return (
          <div
            key={node.id}
            role="treeitem"
            data-id={node.id}
            aria-level={depth}
            aria-expanded={node.children ? open.includes(node.id) : undefined}
            aria-selected={node.id === current}
            tabIndex={node.id === tabStop ? 0 : -1}
            style={{ paddingLeft: 8 + (depth - 1) * 18 }}
            onKeyDown={(event) => press(event, row, at)}
            onClick={() => {
              setActive(node.id);
              if (node.children) toggle(node.id);
              else onOpen(node.id);
            }}
          >
            <span className="part-turn">{node.children && <Icon name="right" />}</span>
            {node.icon && <Icon name={node.icon} />}
            <span>{node.label}</span>
          </div>
        );
      })}
    </div>
  );
}
