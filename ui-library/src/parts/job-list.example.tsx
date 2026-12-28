import { JobList } from '../ui/JobList';

const more = [{ label: 'Run again', icon: 'retry' as const, onPress: () => {} }];

export default function Example() {
  return (
    <JobList
      onOpen={() => {}}
      jobs={[
        {
          id: '1',
          name: 'Find a carrier',
          state: 'waiting',
          line: 'Two offers',
          time: '9:20',
          actions: more,
        },
        {
          id: '2',
          name: 'Check invoices',
          state: 'working',
          line: '42 of 60',
          progress: 0.7,
          time: '9:12',
          actions: more,
        },
        {
          id: '3',
          name: 'Count stock in Reno',
          state: 'done',
          line: '3 items are low',
          time: '6:00',
          actions: more,
        },
        {
          id: '4',
          name: 'Read a price list',
          state: 'failed',
          line: 'The file is locked',
          time: 'Tue',
          actions: more,
        },
      ]}
    />
  );
}

export function Empty() {
  return <JobList jobs={[]} onOpen={() => {}} empty="No agent has worked yet." />;
}
