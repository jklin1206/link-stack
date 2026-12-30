'use client';
import type { ReactNode } from 'react';
import { Button, Icon, Problem, type Tone } from '../../base/Controls';
import { IconButton } from '../icon-button/IconButton';
import { useTasks } from '../../base/useTasks';
import './Notice.css';

export type NoticeProps = {
  tone?: Tone;
  /** What is true, in one sentence. */
  title: string;
  /** What it means for the person, or what to do. */
  children?: ReactNode;
  action?: { label: string; onPress: () => void | Promise<void> };
  onDismiss?: () => void;
};

const iconOf = {
  you: 'warning',
  bad: 'warning',
  ok: 'check',
  busy: 'info',
  plain: 'info',
} as const;

export function Notice({ tone = 'plain', title, children, action, onDismiss }: NoticeProps) {
  const { isBusy, failure, run } = useTasks({ forgets: true });
  return (
    <div
      className="part-box part-notice"
      data-tone={tone}
      role={tone === 'bad' ? 'alert' : 'status'}
    >
      <Icon name={iconOf[tone]} />
      <div>
        <strong>{title}</strong>
        {children && <div className="part-text">{children}</div>}
        {failure('action') && <Problem>{failure('action')}</Problem>}
      </div>
      {action && (
        <Button quiet busy={isBusy('action')} onClick={() => run('action', action.onPress)}>
          {action.label}
        </Button>
      )}
      {onDismiss && <IconButton icon="cross" label="Dismiss" onClick={onDismiss} />}
    </div>
  );
}
