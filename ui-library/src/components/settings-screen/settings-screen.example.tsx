import { useState } from 'react';
import { Button } from '../../base/Controls';
import { InvitePeople } from '../invite-people/InvitePeople';
import { PermissionTable } from '../permission-table/PermissionTable';
import { Select } from '../select/Select';
import { SettingsRows } from '../settings-rows/SettingsRows';
import { SettingsScreen } from './SettingsScreen';
import { Switch } from '../switch/Switch';
import { TextArea } from '../text-area/TextArea';
import { TextField } from '../text-field/TextField';

const menu = {
  title: 'Harbor Tooling',
  current: 'settings',
  onOpen: () => {},
  groups: [
    {
      items: [
        { id: 'home', label: 'Home', icon: 'home' as const },
        { id: 'inbox', label: 'Inbox', icon: 'inbox' as const, count: 4 },
        { id: 'invoices', label: 'Invoices', icon: 'file' as const },
        { id: 'orders', label: 'Orders', icon: 'package' as const },
        { id: 'suppliers', label: 'Suppliers', icon: 'truck' as const },
      ],
    },
    {
      name: 'Agents',
      items: [{ id: 'agents', label: 'Jobs', icon: 'agent' as const, busy: true }],
    },
  ],
  foot: 'Dana Reyes',
};

const start = [
  {
    id: '1',
    name: 'Dana Reyes',
    line: 'dana@example.com',
    role: 'Owner',
    locked: 'The only owner',
  },
  { id: '2', name: 'Lee Park', line: 'lee@example.com', role: 'Buyer' },
  { id: '3', name: 'Buying agent', agent: true, line: 'Orders under $500', role: 'Buyer' },
];

const pickUp = { street: '14 Quay Road', town: 'Northline', hours: '7 to 15', note: '' };
const wait = () => new Promise<void>((done) => setTimeout(done, 300));

export default function Example() {
  const [saved, setSaved] = useState(pickUp);
  const [draft, setDraft] = useState(pickUp);
  const keys = Object.keys(pickUp) as (keyof typeof pickUp)[];
  const [page, setPage] = useState('general');
  const [limit, setLimit] = useState('500');
  const [isDaily, setDaily] = useState(true);
  const [isLate, setLate] = useState(false);
  const [people, setPeople] = useState(start);
  return (
    <SettingsScreen
      menu={menu}
      current={page}
      onOpen={setPage}
      pages={[
        {
          id: 'general',
          label: 'General',
          content: (
            <>
              <SettingsRows
                title="Agent"
                line="What it may do without asking."
                rows={[
                  {
                    id: 'limit',
                    name: 'Order without asking',
                    line: 'Above this it waits for you.',
                    control: (save) => (
                      <Select
                        hideLabel
                        label="Order without asking"
                        value={limit}
                        onChange={(next) =>
                          save(async () => {
                            await wait();
                            setLimit(next);
                          })
                        }
                        options={[
                          { value: '0', label: 'Never' },
                          { value: '500', label: 'Up to $500' },
                          { value: '2000', label: 'Up to $2,000' },
                        ]}
                      />
                    ),
                  },
                  {
                    id: 'memory',
                    name: 'What it remembers',
                    line: '12 facts about your suppliers.',
                    control: <Button quiet>Open</Button>,
                  },
                ]}
              />
              <SettingsRows
                title="Emails"
                rows={[
                  {
                    id: 'daily',
                    name: 'Morning summary',
                    line: 'At 7:00 on weekdays.',
                    control: (save) => (
                      <Switch
                        hideLabel
                        label="Morning summary"
                        checked={isDaily}
                        onChange={(on) =>
                          save(async () => {
                            await wait();
                            setDaily(on);
                          })
                        }
                      />
                    ),
                  },
                  {
                    id: 'late',
                    name: 'Late orders',
                    line: 'As soon as one is late.',
                    control: (save) => (
                      <Switch
                        hideLabel
                        label="Late orders"
                        checked={isLate}
                        onChange={(on) =>
                          save(async () => {
                            await wait();
                            setLate(on);
                          })
                        }
                      />
                    ),
                  },
                ]}
              />
            </>
          ),
        },
        {
          id: 'pick-up',
          label: 'Pick-up',
          save: {
            count: keys.filter((key) => saved[key] !== draft[key]).length,
            onSave: async () => {
              await wait();
              setSaved(draft);
            },
            onDiscard: () => setDraft(saved),
          },
          content: (
            <>
              {(
                [
                  ['street', 'Street'],
                  ['town', 'Town'],
                  ['hours', 'Open for trucks'],
                ] as const
              ).map(([key, label]) => (
                <TextField
                  key={key}
                  label={label}
                  value={draft[key]}
                  onChange={(next) => setDraft({ ...draft, [key]: next })}
                />
              ))}
              <TextArea
                label="Note for drivers"
                value={draft.note}
                onChange={(note) => setDraft({ ...draft, note })}
              />
            </>
          ),
        },
        {
          id: 'people',
          label: 'People',
          content: (
            <>
              <InvitePeople
                defaultRole="viewer"
                roles={[
                  { value: 'viewer', label: 'Viewer', line: 'Sees orders' },
                  { value: 'buyer', label: 'Buyer', line: 'Makes orders' },
                ]}
                onInvite={() => {}}
              />
              <PermissionTable
                people={people}
                roles={['Owner', 'Buyer', 'Viewer']}
                onChange={(id, role) =>
                  setPeople(people.map((each) => (each.id === id ? { ...each, role } : each)))
                }
                onRemove={(id) => setPeople(people.filter((each) => each.id !== id))}
              />
            </>
          ),
        },
      ]}
    />
  );
}
