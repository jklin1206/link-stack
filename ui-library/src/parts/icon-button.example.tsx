import { IconButton } from '../ui/IconButton';

export default function Example() {
  return (
    <div style={{ display: 'flex', gap: 4 }}>
      <IconButton icon="edit" label="Edit" />
      <IconButton icon="copy" label="Copy" />
      <IconButton icon="trash" label="Delete" danger />
      <IconButton icon="more" label="More" />
    </div>
  );
}

export function WithWords() {
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
      <IconButton showLabel icon="edit" label="Edit" />
      <IconButton showLabel="phone" icon="upload" label="Share" />
    </div>
  );
}
