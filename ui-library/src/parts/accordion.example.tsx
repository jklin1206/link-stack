import { Accordion } from '../ui/Accordion';

export default function Example() {
  return (
    <Accordion
      openAtStart={['late']}
      items={[
        {
          id: 'late',
          title: 'What happens when an order is late?',
          content: 'The agent writes to the supplier, then tells you the new date.',
        },
        {
          id: 'price',
          title: 'Can the agent change a price?',
          content: 'No. It suggests the change, and you apply it.',
        },
        {
          id: 'stop',
          title: 'How do I stop it?',
          content: 'Press Stop on the run. Nothing after that step is done.',
        },
      ]}
    />
  );
}
