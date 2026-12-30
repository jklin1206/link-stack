'use client';
import type { ReactNode } from 'react';
import { ConfirmDialog } from '../confirm-dialog/ConfirmDialog';
import { Button, Icon, Problem, Tag } from '../../base/Controls';
import { useTasks } from '../../base/useTasks';
import './ConnectionList.css';

export type ConnectionListProps = {
  connections: {
    id: string;
    name: string;
    /** The logo, 24 px. Without it, a plain mark shows. */
    logo?: ReactNode;
    /** What the app and the agent do with it. */
    line: string;
    state: 'on' | 'off' | 'broken';
    /** For `on`: how fresh it is. For `broken`: why it stopped, and since when. */
    note?: string;
  }[];
  /** Also runs for "Connect again". */
  onConnect: (id: string) => void | Promise<void>;
  onDisconnect: (id: string) => void | Promise<void>;
};

export function ConnectionList({ connections, onConnect, onDisconnect }: ConnectionListProps) {
  const { isBusy, failure, run } = useTasks();
  return (
    <ul className="part-panel part-connections" aria-label="Connections">
      {connections.map(({ id, name, logo, line, state, note }) => (
        <li key={id}>
          <span className="part-logo" aria-hidden="true">
            {logo ?? <Icon name="link" />}
          </span>
          <div>
            <strong>
              {name}
              {state === 'on' && <Tag tone="ok">On</Tag>}
              {state === 'broken' && <Tag tone="bad">Stopped</Tag>}
            </strong>
            <span>{line}</span>
            {note && <span data-bad={state === 'broken' ? '' : undefined}>{note}</span>}
            {failure(id) && <Problem>{failure(id)}</Problem>}
          </div>
          <div className="part-do">
            {state !== 'on' && (
              <Button
                quiet={state === 'off'}
                busy={isBusy(id)}
                aria-label={state === 'off' ? `Connect ${name}` : `Connect ${name} again`}
                onClick={() => run(id, () => onConnect(id))}
              >
                {state === 'off' ? 'Connect' : 'Connect again'}
              </Button>
            )}
            {state !== 'off' && (
              <ConfirmDialog
                title={`Disconnect ${name}?`}
                line="Nothing new comes in. What is here already stays."
                action="Disconnect"
                onConfirm={() => onDisconnect(id)}
                trigger={
                  <Button quiet aria-label={`Disconnect ${name}`}>
                    Disconnect
                  </Button>
                }
              />
            )}
          </div>
        </li>
      ))}
    </ul>
  );
}
