'use client';
import { Popover as Base } from '@base-ui/react/popover';
import type { ReactElement, ReactNode } from 'react';
import { givesFocusBack } from '../../base/keyboard';
import '../../base/base.css';
import { usePortal } from '../../base/portal';
import { useSafeClose } from '../../base/useSafeClose';
import './Popover.css';

export type PopoverProps = {
  /** The button that opens it. */
  trigger: ReactElement<Record<string, unknown>>;
  title?: string;
  /** Fields or facts. Keep it to one small job. */
  children: ReactNode;
  side?: 'top' | 'right' | 'bottom' | 'left';
  align?: 'start' | 'center' | 'end';
  /** Set both to open and close it from the app. */
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
};

export function Popover({
  trigger,
  title,
  children,
  side = 'bottom',
  align = 'start',
  open,
  onOpenChange,
}: PopoverProps) {
  const portal = usePortal();
  const close = useSafeClose(onOpenChange);
  return (
    <Base.Root open={open} onOpenChange={close.onOpenChange}>
      <Base.Trigger render={trigger} />
      <Base.Portal container={portal}>
        <Base.Positioner className="part-positioner" side={side} align={align} sideOffset={6}>
          <Base.Popup
            ref={givesFocusBack}
            className="part-box part-popup part-popover"
            onInput={close.onInput}
          >
            {title && <Base.Title>{title}</Base.Title>}
            {children}
          </Base.Popup>
        </Base.Positioner>
      </Base.Portal>
    </Base.Root>
  );
}
