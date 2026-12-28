import { Avatar } from '../ui/Avatar';
import { DescriptionList } from '../ui/DescriptionList';
import { HoverCard } from '../ui/HoverCard';

export default function Example() {
  return (
    <p style={{ margin: 0 }}>
      The hut opens on June 12. Ask{' '}
      <HoverCard trigger={<a href="#hover-card">Marta Lindqvist</a>}>
        <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
          <Avatar name="Marta Lindqvist" />
          <strong>Marta Lindqvist</strong>
        </div>
        <DescriptionList
          items={[
            { name: 'Job', value: 'Hut warden' },
            { name: 'Hut', value: 'Grey Ridge' },
            { name: 'On site', value: 'June to September' },
          ]}
        />
      </HoverCard>{' '}
      for the keys.
    </p>
  );
}
