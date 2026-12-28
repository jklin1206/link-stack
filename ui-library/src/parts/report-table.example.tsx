import { ReportTable } from '../ui/ReportTable';

export default function Example() {
  return (
    <ReportTable
      label="Spend by supplier, December"
      rowName="Supplier"
      columns={[
        { id: 'orders', name: 'Orders' },
        { id: 'spend', name: 'December', kind: 'money' },
        { id: 'before', name: 'November', kind: 'money' },
        { id: 'change', name: 'Change', kind: 'change' },
        { id: 'onTime', name: 'On time', kind: 'percent' },
      ]}
      groups={[
        {
          id: 'tooling',
          name: 'Tooling',
          rows: [
            {
              id: 'harbor',
              name: 'Harbor Tooling',
              values: { orders: 14, spend: 18420, before: 17100, change: 0.077, onTime: 0.93 },
            },
            {
              id: 'kestrel',
              name: 'Kestrel Supply',
              values: { orders: 9, spend: 12210, before: 13800, change: -0.115, onTime: 0.96 },
            },
          ],
          subtotal: { orders: 23, spend: 30630, before: 30900, change: -0.009 },
        },
        {
          id: 'safety',
          name: 'Safety equipment',
          rows: [
            {
              id: 'hallam',
              name: 'Hallam Industrial',
              values: { orders: 6, spend: 4380, before: 4380, change: 0, onTime: 0.71 },
            },
            {
              id: 'alder',
              name: 'Alder & Sons Protective Wear',
              values: { orders: 2, spend: 960, before: null, change: null, onTime: null },
            },
          ],
          subtotal: { orders: 8, spend: 5340, before: 4380, change: 0.219 },
        },
      ]}
      total={{ orders: 31, spend: 35970, before: 35280, change: 0.02 }}
    />
  );
}
