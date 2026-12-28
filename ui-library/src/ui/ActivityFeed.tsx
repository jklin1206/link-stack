'use client';
import type { ReactNode } from 'react';
import { Avatar } from './Avatar';
import { Button, Tag } from './Controls';
import { useTasks } from './useTasks';
import './ActivityFeed.css';

export type Activity = {
  id: string;
  who: string;
  agent?: boolean;
  /** What they did, after the name, such as "sent the order". */
  did: ReactNode;
  time: string;
  /** It was called off. */
  cancelled?: boolean;
  /** For something the agent did that can be taken back. */
  onUndo?: () => void | Promise<void>;
};

export type ActivityFeedProps = {
  days: { name: string; items: Activity[] }[];
  /** Which end of the list is the newest. It is said above the list. */
  order?: 'newest' | 'oldest';
};

export function ActivityFeed({ days, order = 'newest' }: ActivityFeedProps) {
  const { isBusy, failure, run } = useTasks();
  return (
    <div className="part-box part-activity">
      {days.flatMap((day) => day.items).length > 1 && (
        <p className="part-activity-order">{order === 'newest' ? 'Newest' : 'Oldest'} first</p>
      )}
      {days.map((day) => (
        <section key={day.name}>
          <h3>{day.name}</h3>
          <ul>
            {day.items.map((item) => (
              <li key={item.id} data-cancelled={item.cancelled ? '' : undefined}>
                <Avatar name={item.who} size="small" {...(item.agent && { agent: true })} />
                <p>
                  <strong>{item.who}</strong> <span className="part-did">{item.did}</span>
                  {item.cancelled && <Tag>Cancelled</Tag>}
                  {failure(item.id) && (
                    <span className="part-problem" role="alert">
                      {failure(item.id)}
                    </span>
                  )}
                </p>
                {item.onUndo && (
                  <Button
                    quiet
                    once
                    busy={isBusy(item.id)}
                    onClick={() => run(item.id, item.onUndo!)}
                  >
                    Undo
                  </Button>
                )}
                <span className="part-time">{item.time}</span>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
