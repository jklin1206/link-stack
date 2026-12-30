'use client';
import { PreviewCard as Base } from '@base-ui/react/preview-card';
import { useEffect, useState, type ReactElement, type ReactNode } from 'react';
import '../../base/keyboard';
import '../../base/base.css';
import { usePortal } from '../../base/portal';
import './HoverCard.css';

export type HoverCardProps = {
  /** A link to the thing itself. A press opens that, so a phone needs no card. */
  trigger: ReactElement<Record<string, unknown>>;
  /** Two or three facts. Never the only copy of one. */
  children: ReactNode;
  side?: 'top' | 'right' | 'bottom' | 'left';
};

export function HoverCard({ trigger, children, side = 'bottom' }: HoverCardProps) {
  const portal = usePortal();
  const [isOpen, setOpen] = useState(false);
  // Only the card closes, not the dialog that the link is in.
  useEffect(() => {
    if (!isOpen) return;
    const close = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      event.preventDefault();
      event.stopPropagation();
      setOpen(false);
    };
    window.addEventListener('keydown', close, true);
    return () => window.removeEventListener('keydown', close, true);
  }, [isOpen]);
  return (
    <Base.Root open={isOpen} onOpenChange={setOpen}>
      <Base.Trigger render={trigger} className="part-hover-link" delay={450} closeDelay={200} />
      <Base.Portal container={portal}>
        <Base.Positioner className="part-positioner" side={side} align="start" sideOffset={6}>
          <Base.Popup className="part-box part-popup part-hover-card">{children}</Base.Popup>
        </Base.Positioner>
      </Base.Portal>
    </Base.Root>
  );
}
