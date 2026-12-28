import { Timeline } from '../ui/Timeline';

export default function Example() {
  return (
    <Timeline
      events={[
        {
          id: '4',
          title: 'Held at the port',
          day: 'Today',
          time: '9:14',
          tone: 'bad',
          line: 'A form is missing.',
        },
        { id: '3', title: 'Left Rotterdam', day: 'Jan 9', time: '6:00' },
        { id: '2', title: 'Packed', day: 'Jan 7', time: '15:30' },
        {
          id: '1',
          title: 'Ordered',
          day: 'Jan 4',
          time: '10:12',
          tone: 'ok',
          line: 'By Dana Reyes',
        },
      ]}
    />
  );
}
