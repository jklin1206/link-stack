import { Button } from '../../base/Controls';
import { JobsScreen } from './JobsScreen';

const menu = {
  title: 'Harbor Tooling',
  current: 'agents',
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

export default function Example() {
  return (
    <JobsScreen
      menu={menu}
      onOpen={() => {}}
      agents={[
        {
          name: 'Buying',
          state: 'waiting',
          line: 'Choose a carrier for Order 4021.',
          action: { label: 'Choose', onPress: () => {} },
        },
        {
          name: 'Invoices',
          state: 'working',
          line: 'Checking 60 invoices.',
          action: { label: 'Pause', onPress: () => {} },
        },
        { name: 'Stock', state: 'idle', line: 'Runs again at 6:00.' },
      ]}
      jobs={[
        {
          id: '1',
          name: 'Find a carrier for Order 4021',
          state: 'waiting',
          line: 'Two offers',
          time: '9:20',
        },
        {
          id: '2',
          name: 'Check January invoices',
          state: 'working',
          line: '42 of 60',
          progress: 0.7,
          time: '9:12',
        },
        {
          id: '3',
          name: 'Count stock in Reno',
          state: 'done',
          line: '3 items are low',
          time: '6:00',
        },
        {
          id: '4',
          name: 'Read the Kestrel price list',
          state: 'failed',
          line: 'The file is locked',
          time: 'Tue',
        },
        {
          id: '5',
          name: 'Write to late suppliers',
          state: 'done',
          line: '5 emails sent',
          time: 'Mon',
        },
        {
          id: '6',
          name: 'Compare glove prices',
          state: 'stopped',
          line: 'Stopped by Dana',
          time: 'Mon',
        },
      ]}
    >
      <Button icon="add">New job</Button>
    </JobsScreen>
  );
}
