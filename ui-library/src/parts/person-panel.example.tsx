import { useState } from 'react';
import { PersonPanel } from '../ui/PersonPanel';

export default function Example() {
  const [seats, setSeats] = useState('8');
  const [tags, setTags] = useState(['vip']);
  const [isCompany, setCompany] = useState(false);
  if (isCompany) {
    return (
      <PersonPanel
        name="Fern & Co"
        line="12 people, since Mar 2025"
        direction="forward"
        back={{ label: 'Maya Okafor', onPress: () => setCompany(false) }}
        figures={[{ label: 'Spent to date', value: '$21,300' }]}
        lists={[
          {
            title: 'People',
            items: [
              { id: '1', name: 'Maya Okafor', line: 'Operations lead', person: true },
              { id: '2', name: 'Chidi Eze', line: 'Finance', person: true },
            ],
          },
        ]}
        history={[{ id: '1', title: 'Moved to the Business plan', time: 'Sep 3' }]}
      />
    );
  }
  return (
    <PersonPanel
      name="Maya Okafor"
      direction="back"
      line="Operations lead at Fern & Co"
      plan={{ text: 'Business plan', tone: 'busy' }}
      contacts={[
        { icon: 'mail', value: 'maya@fern.example' },
        { icon: 'phone', value: '+234 801 555 0142' },
      ]}
      figures={[
        { label: 'Spent to date', value: '$14,880' },
        { label: 'Per month', value: '$620' },
      ]}
      tags={{
        tags: [
          { id: 'vip', label: 'Key account', tone: 'you' },
          { id: 'trial', label: 'Trial', tone: 'busy' },
        ],
        value: tags,
        onChange: setTags,
      }}
      facts={[
        { id: 'seats', label: 'Seats', value: seats, onSave: setSeats },
        { id: 'since', label: 'Customer since', value: 'Mar 2025' },
      ]}
      lists={[
        {
          title: 'Works at',
          items: [
            {
              id: 'fern',
              name: 'Fern & Co',
              line: '12 people',
              icon: 'building',
              onOpen: () => setCompany(true),
            },
          ],
        },
        {
          title: 'Other conversations',
          items: [{ id: '1', name: 'Gift cards at checkout', line: 'Closed Dec 3', icon: 'chat' }],
        },
      ]}
      history={[
        { id: '2', title: 'Asked about the export', time: 'Today, 9:38' },
        { id: '1', title: 'Added two seats', time: 'Dec 2' },
      ]}
    />
  );
}
