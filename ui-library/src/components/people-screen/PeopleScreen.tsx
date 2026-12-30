'use client';
import { useState } from 'react';
import { AppFrame, type AppFrameProps } from '../app-frame/AppFrame';
import { Button } from '../../base/Controls';
import { InvitePeople, type InvitePeopleProps } from '../invite-people/InvitePeople';
import { PermissionTable, type PermissionTableProps } from '../permission-table/PermissionTable';
import { SearchField } from '../search-field/SearchField';
import { SettingsRows } from '../settings-rows/SettingsRows';
import { TopBar } from '../top-bar/TopBar';
import { UsageMeter, type UsageMeterProps } from '../usage-meter/UsageMeter';
import { useTasks } from '../../base/useTasks';
import './PeopleScreen.css';

export type PeopleScreenProps = {
  menu: AppFrameProps['menu'];
  title?: string;
  people: PermissionTableProps;
  invite: InvitePeopleProps;
  /** Asked, but not here yet. */
  waiting?: { id: string; email: string; line: string }[];
  onAgain: (id: string) => void | Promise<void>;
  onCancel: (id: string) => void | Promise<void>;
  seats?: UsageMeterProps;
};

const searchFrom = 8;

export function PeopleScreen({
  menu,
  title = 'People',
  people,
  invite,
  waiting = [],
  onAgain,
  onCancel,
  seats,
}: PeopleScreenProps) {
  const [text, setText] = useState('');
  const { isBusy, failure, run } = useTasks();
  const found = people.people.filter(({ name, line }) =>
    `${name} ${line}`.toLowerCase().includes(text.trim().toLowerCase()),
  );
  return (
    <AppFrame menu={menu}>
      <div className="part-people-page">
        <TopBar title={title} />
        <InvitePeople {...invite} />
        {seats && <UsageMeter {...seats} />}
        {people.people.length >= searchFrom && (
          <SearchField
            value={text}
            onChange={setText}
            placeholder="Search people"
            count={found.length}
          />
        )}
        {found.length > 0 ? (
          <PermissionTable {...people} people={found} />
        ) : (
          <p>Nobody fits “{text}”.</p>
        )}
        {waiting.length > 0 && (
          <SettingsRows
            title="Waiting for an answer"
            rows={waiting.map(({ id, email, line }) => ({
              id,
              name: email,
              line: failure(id) ?? line,
              control: (
                <div className="part-two">
                  <Button
                    quiet
                    aria-label={`Send again to ${email}`}
                    busy={isBusy(id)}
                    onClick={() => run(id, () => onAgain(id))}
                  >
                    Send again
                  </Button>
                  <Button
                    quiet
                    aria-label={`Cancel for ${email}`}
                    disabled={isBusy(id)}
                    onClick={() => run(id, () => onCancel(id))}
                  >
                    Cancel
                  </Button>
                </div>
              ),
            }))}
          />
        )}
      </div>
    </AppFrame>
  );
}
