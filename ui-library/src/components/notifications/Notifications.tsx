'use client';
import { Popover as Base } from '@base-ui/react/popover';
import { useState } from 'react';
import { Icon } from '../../base/Controls';
import { format } from '../format/format';
import '../../base/keyboard';
import '../../base/base.css';
import {
  NotificationList,
  type NotificationListProps,
} from '../notification-list/NotificationList';
import { usePortal } from '../../base/portal';
import './Notifications.css';

export type NotificationsProps = NotificationListProps;

/** The bell, with how many are new, and the list behind it. */
export function Notifications({ items, onOpen, footer, ...list }: NotificationsProps) {
  const portal = usePortal();
  const [isOpen, setOpen] = useState(false);
  const unread = items.filter((item) => item.unread).length;
  const label = unread
    ? `Notifications, ${format.count(unread)} not read`
    : 'Notifications, all read';
  return (
    <Base.Root open={isOpen} onOpenChange={setOpen}>
      <Base.Trigger className="part-box part-bell" aria-label={label}>
        <Icon name="bell" />
        {unread > 0 && (
          <span key={unread} aria-hidden="true">
            {unread > 99 ? '99+' : unread}
          </span>
        )}
      </Base.Trigger>
      <Base.Portal container={portal}>
        <Base.Positioner className="part-positioner" align="end" sideOffset={8}>
          <Base.Popup className="part-box part-popup part-bell-popup" aria-label="Notifications">
            <NotificationList
              {...list}
              items={items}
              onOpen={(id) => {
                setOpen(false);
                onOpen(id);
              }}
              {...(footer && {
                footer: {
                  label: footer.label,
                  onPress: () => {
                    setOpen(false);
                    footer.onPress();
                  },
                },
              })}
            />
          </Base.Popup>
        </Base.Positioner>
      </Base.Portal>
    </Base.Root>
  );
}
