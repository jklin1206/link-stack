import { Avatar } from '../avatar/Avatar';
import { DescriptionList } from '../description-list/DescriptionList';
import { HoverCard } from './HoverCard';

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
