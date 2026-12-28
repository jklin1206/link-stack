import { RelatedList } from '../ui/RelatedList';

export default function Example() {
  return (
    <RelatedList
      title="People"
      add={{ label: 'Add a person', onPress: () => {} }}
      items={[
        { id: '1', name: 'Maya Okafor', line: 'Operations lead', person: true, onOpen: () => {} },
        { id: '2', name: 'Chidi Eze', line: 'Finance', person: true, onOpen: () => {} },
        {
          id: '3',
          name: 'Ngozi Adeyemi',
          line: 'Legal',
          person: true,
          tag: { text: 'Signs', tone: 'you' },
        },
      ]}
    />
  );
}
