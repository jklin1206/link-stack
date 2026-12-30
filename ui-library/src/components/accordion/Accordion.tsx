'use client';
import { Accordion as Base } from '@base-ui/react/accordion';
import type { ReactNode } from 'react';
import { Icon } from '../../base/Controls';
import '../../base/keyboard';
import './Accordion.css';

export type AccordionProps = {
  items: { id: string; title: string; content: ReactNode }[];
  /** The ones open at the start. */
  openAtStart?: string[];
  /** Lets more than one stay open. */
  many?: boolean;
};

export function Accordion({ items, openAtStart = [], many }: AccordionProps) {
  return (
    <Base.Root className="part-panel part-accordion" defaultValue={openAtStart} multiple={many}>
      {items.map((item) => (
        <Base.Item key={item.id} value={item.id} className="part-fold">
          <Base.Header>
            <Base.Trigger>
              {item.title}
              <Icon name="down" />
            </Base.Trigger>
          </Base.Header>
          <Base.Panel className="part-fold-panel">
            <div>{item.content}</div>
          </Base.Panel>
        </Base.Item>
      ))}
    </Base.Root>
  );
}
