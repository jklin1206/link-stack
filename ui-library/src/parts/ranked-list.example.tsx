import { format } from '../ui/format';
import { RankedList } from '../ui/RankedList';

export default function Example() {
  return (
    <RankedList
      title="Top requests by revenue"
      format={(value) => format.money(value)}
      onOpen={() => {}}
      items={[
        { id: 'offline', label: 'Work offline on site', value: 48200, line: '31 customers' },
        {
          id: 'quote',
          label: 'Turn a visit report into a quote',
          value: 36500,
          line: '18 customers',
        },
        { id: 'sms', label: 'Arrival text to the customer', value: 21900, line: '24 customers' },
        { id: 'xero', label: 'Send paid invoices to Xero', value: 12400, line: '9 customers' },
      ]}
    />
  );
}
