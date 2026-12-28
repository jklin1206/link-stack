import { DescriptionList } from '../ui/DescriptionList';

export default function Example() {
  return (
    <DescriptionList
      items={[
        { name: 'Supplier', value: 'Harbor Tooling' },
        { name: 'Total', value: '$1,520.00' },
        { name: 'Due', value: 'Jan 21, 2027' },
        { name: 'Discount' },
      ]}
    />
  );
}

export function LinksAndCopies() {
  return (
    <DescriptionList
      items={[
        { name: 'Berth', value: 'B 14' },
        {
          name: 'Email',
          value: 'harbormaster@northquay.example',
          href: 'mailto:harbormaster@northquay.example',
          copy: true,
        },
        { name: 'Mooring reference', value: 'NQ-2027-0114', copy: true },
        { name: 'Second contact' },
      ]}
    />
  );
}
