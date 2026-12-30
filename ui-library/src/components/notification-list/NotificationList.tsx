'use client';
import { Avatar } from '../avatar/Avatar';
import { Button } from '../../base/Controls';
import { EmptyState } from '../empty-state/EmptyState';
import { Skeleton } from '../skeleton/Skeleton';
import './NotificationList.css';

export type Notification = {
  id: string;
  who: string;
  agent?: boolean;
  /** What happened, in one sentence. */
  text: string;
  time: string;
  unread?: boolean;
};

export type NotificationListProps = {
  items: Notification[];
  onOpen: (id: string) => void;
  onReadAll: () => void;
  empty?: string;
  loading?: boolean;
  /** Why they could not load. */
  problem?: string;
  onRetry?: () => void;
  /** The way to all of them, or to their settings. */
  footer?: { label: string; onPress: () => void };
};

export function NotificationList({
  items,
  onOpen,
  onReadAll,
  empty = 'Nothing new.',
  loading,
  problem,
  onRetry,
  footer,
}: NotificationListProps) {
  const unread = items.filter((item) => item.unread).length;
  return (
    <div className="part-panel part-notifications">
      <div className="part-top">
        <strong>Notifications</strong>
        {unread > 0 && (
          <Button quiet onClick={onReadAll}>
            Mark all as read
          </Button>
        )}
      </div>
      {problem !== undefined && (
        <div role="alert">
          <EmptyState icon="warning" title={problem}>
            {onRetry && <Button onClick={onRetry}>Try again</Button>}
          </EmptyState>
        </div>
      )}
      {problem === undefined && items.length === 0 && loading && (
        <Skeleton shape="rows" count={3} label="Loading notifications" />
      )}
      {problem === undefined && items.length === 0 && !loading && <p>{empty}</p>}
      <ul>
        {items.map((item) => (
          <li key={item.id}>
            <button type="button" onClick={() => onOpen(item.id)}>
              <Avatar name={item.who} {...(item.agent && { agent: true })} />
              <span>
                {item.text}
                <span>{item.time}</span>
              </span>
              {item.unread && <i role="img" aria-label="Not read" />}
            </button>
          </li>
        ))}
      </ul>
      {footer && (
        <button type="button" className="part-notifications-all" onClick={footer.onPress}>
          {footer.label}
        </button>
      )}
    </div>
  );
}
