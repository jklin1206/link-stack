import { useState } from 'react';
import { AuditLog, type AuditEntry } from '../ui/AuditLog';

const amsterdam = { place: 'Amsterdam, NL', ip: '192.0.2.14', device: 'Safari on a Mac' };
const bristol = { place: 'Bristol, GB', ip: '198.51.100.7', device: 'Chrome on Windows' };
const entries: AuditEntry[] = [
  {
    id: '1',
    at: '2027-01-14T09:12:00Z',
    who: { name: 'Dana Reyes' },
    action: 'changed the due date of',
    target: 'INV-2027-014',
    kind: 'Invoice',
    from: amsterdam,
    changes: [{ field: 'Due date', before: 'Feb 3, 2027', after: 'Feb 17, 2027' }],
  },
  {
    id: '2',
    at: '2027-01-14T08:40:00Z',
    who: { name: 'Priya Nair' },
    action: 'invited',
    target: 'sam@meridian.example',
    kind: 'Person',
    from: bristol,
  },
  {
    id: '3',
    at: '2027-01-13T16:05:00Z',
    who: { name: 'Dana Reyes' },
    action: 'refunded a payment on',
    target: 'INV-2027-009',
    kind: 'Payment',
    from: amsterdam,
    changes: [{ field: 'Refunded', before: '$0.00', after: '$480.00' }],
  },
  {
    id: '4',
    at: '2027-01-13T11:30:00Z',
    who: { name: 'Priya Nair' },
    action: 'deleted the draft',
    target: 'INV-2027-012',
    kind: 'Invoice',
    from: bristol,
  },
];

export default function Example() {
  const [said, setSaid] = useState('');
  return (
    <div className="part-box" style={{ display: 'grid', gap: 8, width: '100%' }}>
      <AuditLog
        entries={entries}
        timeZone="Europe/Amsterdam"
        onExport={(found) => setSaid(`Exported ${found.length} entries`)}
      />
      <span role="status">{said}</span>
    </div>
  );
}
