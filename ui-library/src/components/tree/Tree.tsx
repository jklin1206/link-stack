'use client';
import { useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from 'react';
import { Icon } from '../../base/Controls';
import type { IconName } from '../../base/icons';
import { glideRows, placesOf } from '../../base/motion';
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
  /** For folders and files: a folder that opens, a file, and a line down from each open folder. */
  files?: boolean;
};

const indent = 18;
const lines = (depth: number) => ({ '--part-lines': `${(depth - 1) * indent}px` }) as CSSProperties;
const idOf = (row: HTMLElement) => row.dataset.id!;

export function Tree({ label, nodes, current, onOpen, openAtStart = [], files }: TreeProps) {
  const [open, setOpen] = useState<readonly string[]>(openAtStart);
  const [active, setActive] = useState(current ?? nodes[0]?.id);
  const root = useRef<HTMLDivElement>(null);
  const before = useRef<Map<string, number>>(undefined);
  const drawn = () => [...root.current!.querySelectorAll<HTMLElement>('[data-id]')];
  useLayoutEffect(() => {
    if (before.current) glideRows(drawn(), before.current, idOf);
    before.current = undefined;
  });
  const flat = (from: TreeNode[], depth: number, parent?: string): Row[] =>
    from.flatMap((node) => [
      { node, depth, parent },
      ...(node.children && open.includes(node.id) ? flat(node.children, depth + 1, node.id) : []),
    ]);
  type Row = { node: TreeNode; depth: number; parent: string | undefined };
  const rows = flat(nodes, 1);
  const tabStop = rows.some(({ node }) => node.id === active) ? active : rows[0]?.node.id;

  const toggle = (id: string) => {
    if (files) before.current = placesOf(drawn(), idOf);
    setOpen((ids) => (ids.includes(id) ? ids.filter((other) => other !== id) : [...ids, id]));
  };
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
    <div
      ref={root}
      className="part-box part-tree"
      data-files={files ? '' : undefined}
      role="tree"
      aria-label={label}
    >
      {rows.map((row, at) => {
        const { node, depth } = row;
        const folder = open.includes(node.id) ? 'folderOpen' : 'folder';
        const icon = node.icon ?? (files ? (node.children ? folder : 'file') : undefined);
        return (
          <div
            key={node.id}
            role="treeitem"
            data-id={node.id}
            aria-level={depth}
            aria-expanded={node.children ? open.includes(node.id) : undefined}
            aria-selected={node.id === current}
            tabIndex={node.id === tabStop ? 0 : -1}
            style={{ paddingLeft: 8 + (depth - 1) * indent, ...(files && lines(depth)) }}
            onKeyDown={(event) => press(event, row, at)}
            onClick={() => {
              setActive(node.id);
              if (node.children) toggle(node.id);
              else onOpen(node.id);
            }}
          >
            <span className="part-turn">{node.children && <Icon name="right" />}</span>
            {icon && <Icon name={icon} />}
            <span>{node.label}</span>
          </div>
        );
      })}
    </div>
  );
}
