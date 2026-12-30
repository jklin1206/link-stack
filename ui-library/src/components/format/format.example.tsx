import { DescriptionList } from '../description-list/DescriptionList';
import { format, formats, shortenMiddle } from './format';

const german = formats({ locale: 'de-DE' });

export default function Example() {
  return (
    <DescriptionList
      items={[
        { name: 'Total', value: format.money(1520.5) },
        { name: 'Spend this year', value: format.money(1_234_567, 'USD', { short: true }) },
        { name: 'Change', value: format.change(-0.031) },
        { name: 'Defects', value: format.percent(0.0004) },
        { name: 'Orders', value: format.plural(12_480, { one: '# order', other: '# orders' }) },
        { name: 'Weight', value: format.count(undefined) },
        { name: 'File', value: format.bytes(4_404_019) },
        { name: 'Time', value: format.duration(84_200) },
        { name: 'People', value: format.list(['Ana', 'Ben', 'Cleo', 'Dana', 'Eli']) },
        { name: 'Name', value: shortenMiddle('harbor-tooling-january-final-approved.csv') },
        { name: 'Total in Germany', value: german.money(1520.5) },
      ]}
    />
  );
}
