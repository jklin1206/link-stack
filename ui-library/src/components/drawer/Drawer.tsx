'use client';
import { Drawer as Base } from '@base-ui/react/drawer';
import { useCallback, type ReactElement, type ReactNode, type RefObject } from 'react';
import { format } from '../format/format';
import { givesFocusBack } from '../../base/keyboard';
import '../../base/base.css';
import { IconButton } from '../icon-button/IconButton';
import { usePortal } from '../../base/portal';
import { useSafeClose } from '../../base/useSafeClose';
import './Drawer.css';

export type DrawerProps = {
  /** The button that opens it. Leave it out to open it from the app with `open`. */
  trigger?: ReactElement<Record<string, unknown>>;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  title: string;
  children: ReactNode;
  /** Buttons that stay at the bottom. */
  actions?: ReactNode;
  /** `bottom` suits a phone. */
  side?: 'right' | 'bottom';
  /** Goes through the list without closing. `at` starts at 1. */
  place?: { at: number; total: number; onMove: (at: number) => void };
  /** The page beside it stays in use, so a press on another row changes what it shows. */
  beside?: boolean;
  /** Where the focus goes on close when what opened it is gone. Without it, the nearest neighbor. */
  returnTo?: RefObject<HTMLElement | null> | undefined;
};

export function Drawer({
  trigger,
  open,
  onOpenChange,
  title,
  children,
  actions,
  side = 'right',
  place,
  beside = false,
  returnTo,
}: DrawerProps) {
  const portal = usePortal();
  const close = useSafeClose(onOpenChange);
  const box = useCallback(
    (popup: HTMLDivElement | null) => givesFocusBack(popup, returnTo),
    [returnTo],
  );
  return (
    <Base.Root
      open={open}
      onOpenChange={close.onOpenChange}
      modal={!beside}
      disablePointerDismissal={beside}
      swipeDirection={side === 'right' ? 'right' : 'down'}
    >
      {trigger && <Base.Trigger render={trigger} />}
      <Base.Portal container={portal}>
        {!beside && <Base.Backdrop className="part-veil" />}
        <Base.Viewport className="part-drawer-view">
          <Base.Popup
            ref={box}
            className="part-box part-drawer"
            data-side={side}
            data-beside={beside ? '' : undefined}
            onInput={close.onInput}
          >
            <div className="part-head">
              <Base.Title aria-live={place && 'polite'}>{title}</Base.Title>
              {place && (
                <>
                  <span>
                    {format.count(place.at)} of {format.count(place.total)}
                  </span>
                  <IconButton
                    icon="left"
                    label="Previous"
                    stays
                    disabled={place.at <= 1}
                    onClick={() => place.onMove(place.at - 1)}
                  />
                  <IconButton
                    icon="right"
                    label="Next"
                    stays
                    disabled={place.at >= place.total}
                    onClick={() => place.onMove(place.at + 1)}
                  />
                </>
              )}
              <Base.Close render={<IconButton icon="cross" label="Close" />} />
            </div>
            <Base.Content className="part-body part-soft-edge">{children}</Base.Content>
            {actions && <div className="part-foot">{actions}</div>}
          </Base.Popup>
        </Base.Viewport>
      </Base.Portal>
    </Base.Root>
  );
}
