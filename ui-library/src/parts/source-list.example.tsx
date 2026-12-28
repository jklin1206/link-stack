import { SourceList } from '../ui/SourceList';

export default function Example() {
  return (
    <SourceList
      sources={[
        {
          id: '1',
          name: 'Kestrel quote.pdf',
          passages: ['40 pieces in stock, delivery on Jan 19.'],
          onOpen: () => {},
        },
        {
          id: '2',
          name: 'Email from Harbor',
          icon: 'mail',
          passages: ['We can ship on Jan 25 at the earliest.', 'A customs form is missing.'],
          onOpen: () => {},
        },
      ]}
    />
  );
}
