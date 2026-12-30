'use client';
import { Tooltip as Base } from '@base-ui/react/tooltip';
import { useEffect, useState, type ReactElement } from 'react';
import '../../base/keyboard';
import '../../base/base.css';
import { usePortal } from '../../base/portal';
import './Tooltip.css';

export type TooltipProps = {
  /** A name or a short fact. Never something a person must know to go on. */
  text: string;
  /** The keys that do the same, such as "⌘K". */
  keys?: string;
  side?: 'top' | 'right' | 'bottom' | 'left';
  /** Shows nothing for now. */
  off?: boolean;
  /** Also opens with a press, for a reason that people on a phone need too. */
  onPress?: boolean;
  /** Only when the text in the element is cut off, for the full name. */
  whenCut?: boolean;
  /** One element that takes the focus, such as a button. */
  children: ReactElement<Record<string, unknown>>;
};

const pressShowsForMs = 3000;

const isCut = (box: Element) =>
  [box, ...box.querySelectorAll('*')].some(
    (each) =>
      // Words for screen readers only stand in a box of one pixel.
      each.clientWidth > 1 &&
      (each.scrollWidth > each.clientWidth ||
        (getComputedStyle(each).webkitLineClamp !== 'none' &&
          each.scrollHeight > each.clientHeight)),
  );

export function Tooltip({
  text,
  keys,
  side = 'top',
  off,
  onPress,
  whenCut,
  children,
}: TooltipProps) {
  const portal = usePortal();
  const [isOpen, setOpen] = useState(false);
  const [presses, setPresses] = useState(0);
  useEffect(() => {
    if (!presses) return;
    const timer = setTimeout(() => setOpen(false), pressShowsForMs);
    return () => clearTimeout(timer);
  }, [presses]);
  return (
    <Base.Root
      disabled={off ?? false}
      open={isOpen && !off}
      onOpenChange={(next, details) => {
        setOpen(next && (!whenCut || (!!details.trigger && isCut(details.trigger))));
        if (details.reason === 'escape-key') details.allowPropagation();
      }}
    >
      <Base.Trigger
        delay={450}
        closeOnClick={!onPress}
        render={children}
        {...(onPress && {
          onClick: () => {
            setOpen(true);
            setPresses((count) => count + 1);
          },
        })}
      />
      <Base.Portal container={portal}>
        <Base.Positioner
          className="part-positioner"
          positionMethod="fixed"
          side={side}
          sideOffset={6}
        >
          <Base.Popup className="part-box part-tooltip">
            {text}
            {keys && <kbd>{keys}</kbd>}
          </Base.Popup>
        </Base.Positioner>
      </Base.Portal>
    </Base.Root>
  );
}
