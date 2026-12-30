'use client';
import { useEffect, useState, type ReactNode } from 'react';
import { AppFrame, type AppFrameProps } from '../app-frame/AppFrame';
import { Approval, type ApprovalProps } from '../approval/Approval';
import { ButtonGroup } from '../button-group/ButtonGroup';
import { Button } from '../../base/Controls';
import { EmptyState } from '../empty-state/EmptyState';
import { format } from '../format/format';
import { Notice } from '../notice/Notice';
import { Swap } from '../swap/Swap';
import { TopBar } from '../top-bar/TopBar';
import { useHeld, useSettled } from '../../base/useSettled';
import './ReviewScreen.css';

export type ReviewItem = {
  id: string;
  approval: Omit<ApprovalProps, 'onApprove' | 'onReject'>;
  /** What the person checks, such as the invoice itself or a `CompareTable`. */
  proof: ReactNode;
  /** Changes that are not the decision, such as an `AssignMenu`. The item stays open after them. */
  tools?: ReactNode;
};

export type ReviewScreenProps = {
  menu: AppFrameProps['menu'];
  title: string;
  items: ReviewItem[];
  /** The id on screen. */
  current: string;
  onMove: (id: string) => void;
  /** Save it, set `answer`, and move to the next one. */
  onApprove: (id: string) => void | Promise<void>;
  onReject: (id: string) => void | Promise<void>;
  /** Clears `answer`. The screen then goes back to that item. Leave it out when an answer is final. */
  onUndo?: (id: string) => void | Promise<void>;
};

type Done = { id: string; text: string; isYes: boolean };

export function ReviewScreen({
  menu,
  title,
  items,
  current,
  onMove,
  onApprove,
  onReject,
  onUndo,
}: ReviewScreenProps) {
  const held = useHeld(items, current);
  const list = held.items;
  const at = list.findIndex((item) => item.id === current);
  const item = list[at];
  const [before, next] = [list[at - 1], list[at + 1]];

  const [done, setDone] = useState<Done[]>([]);
  const [asked, setAsked] = useState<string>();
  const [isLookingAgain, setLookingAgain] = useState(false);
  const [direction, setDirection] = useState<'forward' | 'back'>('forward');
  const settled = useSettled(current, asked);
  const last = done.at(-1);

  const move = (id: string) => {
    setDirection(list.findIndex((each) => each.id === id) < at ? 'back' : 'forward');
    setAsked(id);
    onMove(id);
  };
  const give = (id: string, asks: string, isYes: boolean) => {
    setAsked(undefined);
    setDirection('forward');
    setLookingAgain(false);
    const keep = () => {
      held.drop(id);
      const text = `${isYes ? 'Approved' : 'Rejected'}: ${asks}`;
      setDone((old) => [...old.filter((each) => each.id !== id), { id, text, isYes }]);
    };
    const saved = isYes ? onApprove(id) : onReject(id);
    if (saved instanceof Promise) return saved.then(keep);
    keep();
  };
  const undo = async (id: string) => {
    await onUndo!(id);
    setDone((old) => old.filter((each) => each.id !== id));
    move(id);
  };

  const isAnswered = list.every((each) => each.approval.answer);
  const isOver = !item || (isAnswered && done.length > 0 && !isLookingAgain);
  const yes = done.filter((each) => each.isYes).length;

  useEffect(() => {
    const press = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      if (event.target instanceof Element && event.target.closest('input, textarea, [role=menu]'))
        return;
      const to = { j: next, k: before }[event.key];
      if (to) move(to.id);
    };
    window.addEventListener('keydown', press);
    return () => window.removeEventListener('keydown', press);
  });

  return (
    <AppFrame menu={menu}>
      <TopBar title={title}>
        {!isOver && (
          <>
            <span className="part-place">
              {at + 1} of {list.length}
            </span>
            <ButtonGroup
              label="Move"
              actions={[
                {
                  label: 'Before (K)',
                  icon: 'left',
                  iconOnly: true,
                  disabled: !before,
                  onPress: () => before && move(before.id),
                },
                {
                  label: 'Next (J)',
                  icon: 'right',
                  iconOnly: true,
                  disabled: !next,
                  onPress: () => next && move(next.id),
                },
              ]}
            />
          </>
        )}
      </TopBar>
      <Swap place={isOver ? '' : current} direction={direction} title=".part-approval strong">
        {isOver ? (
          <div className="part-review-over" {...settled}>
            <EmptyState
              icon="check"
              title={done.length ? 'All reviewed' : 'Nothing to review'}
              line={
                done.length
                  ? `${format.count(yes)} approved, ${format.count(done.length - yes)} rejected.`
                  : 'New ones appear here.'
              }
            >
              {last && onUndo && (
                <Button quiet icon="undo" onClick={() => void undo(last.id)}>
                  Undo the last one
                </Button>
              )}
              {item && (
                <Button
                  quiet
                  onClick={() => {
                    setLookingAgain(true);
                    move(list[0]!.id);
                  }}
                >
                  Look at them again
                </Button>
              )}
            </EmptyState>
            {done.length > 0 && (
              <ul aria-label="Done">
                {done.map((each) => (
                  <li key={each.id}>{each.text}</li>
                ))}
              </ul>
            )}
          </div>
        ) : (
          <div className="part-review">
            <div>{item.proof}</div>
            <div>
              <div className="part-review-answer" {...settled}>
                {item.tools && <div className="part-review-tools">{item.tools}</div>}
                <Approval
                  key={item.id}
                  {...item.approval}
                  onApprove={() => give(item.id, item.approval.title, true)}
                  onReject={() => give(item.id, item.approval.title, false)}
                />
              </div>
              {last && (
                <Notice
                  key={last.id}
                  title={last.text}
                  {...(onUndo && { action: { label: 'Undo', onPress: () => undo(last.id) } })}
                />
              )}
            </div>
          </div>
        )}
      </Swap>
    </AppFrame>
  );
}
