import { Tag } from '../../base/Controls';

export default function Example() {
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
      <Tag tone="you">Needs you</Tag>
      <Tag tone="busy">Working</Tag>
      <Tag tone="ok">Sent</Tag>
      <Tag tone="bad">Late</Tag>
      <Tag>Draft</Tag>
    </div>
  );
}
