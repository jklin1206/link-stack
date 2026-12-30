'use client';
import { Avatar } from '../avatar/Avatar';
import { Button } from '../../base/Controls';
import { useTasks } from '../../base/useTasks';
import './AgentStatus.css';

export type AgentStatusProps = {
  name: string;
  state: 'working' | 'waiting' | 'paused' | 'idle' | 'failed';
  /** What it does, or what it waits for, in one line. */
  line: string;
  action?: { label: string; onPress: () => void | Promise<void> };
};

const say = {
  working: 'Working',
  waiting: 'Waits for you',
  paused: 'Paused',
  idle: 'Ready',
  failed: 'Stopped by a problem',
};

export function AgentStatus({ name, state, line, action }: AgentStatusProps) {
  const { isBusy, failure, run } = useTasks({ forgets: true });
  return (
    <div className="part-panel part-agent-status" data-state={state}>
      <span className="part-face">
        <Avatar agent name={name} size="normal" />
        <i />
      </span>
      <div>
        <strong>{name}</strong>
        <p role="status">
          {say[state]}. {failure('action') ?? line}
        </p>
      </div>
      {action && (
        <Button quiet busy={isBusy('action')} onClick={() => run('action', action.onPress)}>
          {action.label}
        </Button>
      )}
    </div>
  );
}
