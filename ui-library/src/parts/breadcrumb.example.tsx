import { Breadcrumb } from '../ui/Breadcrumb';

export default function Example() {
  return (
    <Breadcrumb
      items={[
        { label: 'Suppliers', onPress: () => {} },
        { label: 'Harbor Tooling', onPress: () => {} },
        { label: 'Order 4021' },
      ]}
    />
  );
}

export function LongPath() {
  return (
    <div style={{ width: '100%', maxWidth: 380 }}>
      <Breadcrumb
        items={[
          { label: 'Suppliers', onPress: () => {} },
          { label: 'North America', onPress: () => {} },
          { label: 'Cutting tools', onPress: () => {} },
          { label: 'Harbor Tooling', onPress: () => {} },
          { label: 'Order 4021' },
        ]}
      />
    </div>
  );
}
