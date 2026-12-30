import { ScrollBox } from './ScrollBox';

const suppliers = [
  'Harbor Tooling',
  'Kestrel Supply',
  'Voltra',
  'Hallam',
  'Ridge Bearings',
  'Summit Valve',
  'Lakeside Pipe',
  'Pioneer Gasket',
  'Union Wire',
  'Westfield Alloys',
  'Canyon Castings',
  'Eastgate Steel',
];

export default function Example() {
  return (
    <ScrollBox label="Suppliers" height={280}>
      <ul>
        {suppliers.map((name, at) => (
          <li
            key={name}
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              padding: '12px 0',
              boxShadow: 'inset 0 -1px var(--part-line)',
            }}
          >
            <span>{name}</span>
            <span style={{ color: 'var(--part-mute)' }}>{8 + ((at * 13) % 40)} quotes</span>
          </li>
        ))}
      </ul>
    </ScrollBox>
  );
}
