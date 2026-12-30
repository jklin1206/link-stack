'use client';
import { Fragment, type ReactNode } from 'react';
import { Tag, type Tone } from '../../base/Controls';
import '../../base/base.css';
import './Timeline.css';

export type TimelineProps = {
  /** The newest first, or the plan from start to end. Say which with `order`. */
  events: {
    id: string;
    title: string;
    time: string;
    line?: ReactNode;
    tone?: Tone;
    /** The day in words, such as "Today". Events of one day stand under it, so `time` is a clock. */
    day?: string;
    /** It will not happen. It reads as called off, wherever it stands. */
    cancelled?: boolean;
  }[];
  /** Which end of the list is the newest. It is said above the list. */
  order?: 'newest' | 'oldest';
};

export function Timeline({ events, order = 'newest' }: TimelineProps) {
  return (
    <div className="part-box part-timeline">
      {events.length > 1 && (
        <p className="part-timeline-order">{order === 'newest' ? 'Newest' : 'Oldest'} first</p>
      )}
      <ol>
        {events.map((event, at) => (
          <Fragment key={event.id}>
            {event.day && event.day !== events[at - 1]?.day && (
              <li className="part-timeline-date">{event.day}</li>
            )}
            <li data-tone={event.tone ?? 'plain'} data-cancelled={event.cancelled ? '' : undefined}>
              <strong>{event.title}</strong>
              <span className="part-time">{event.time}</span>
              {(event.line || event.cancelled) && (
                <div>
                  {event.cancelled && <Tag>Cancelled</Tag>} {event.line}
                </div>
              )}
            </li>
          </Fragment>
        ))}
      </ol>
    </div>
  );
}
