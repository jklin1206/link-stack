import { useState } from 'react';
import { AgentTable } from '../ui/AgentTable';

const start = [
  { row: '1', column: 'city', why: 'From their website' },
  { row: '2', column: 'terms', from: '15 days', why: 'From the last invoice' },
  { row: '3', column: 'city', why: 'From their website' },
];

export default function Example() {
  const [edits, setEdits] = useState(start);
  const isOn = (row: string, column: string) =>
    edits.some((edit) => edit.row === row && edit.column === column);
  const [isKept, setKept] = useState(false);
  const filled = (row: string, column: string, value: string, old?: string) =>
    isKept || isOn(row, column) ? { [column]: value } : old ? { [column]: old } : {};
  return (
    <AgentTable
      label="Suppliers"
      columns={[
        { id: 'name', name: 'Supplier' },
        { id: 'city', name: 'City' },
        { id: 'terms', name: 'Terms', number: true },
      ]}
      rows={[
        { id: '1', cells: { name: 'Harbor', terms: '30 days', ...filled('1', 'city', 'Dayton') } },
        {
          id: '2',
          cells: { name: 'Kestrel', city: 'Reno', ...filled('2', 'terms', '30 days', '15 days') },
        },
        { id: '3', cells: { name: 'Hallam', terms: '45 days', ...filled('3', 'city', 'Tulsa') } },
      ]}
      edits={edits}
      onKeep={() => {
        setKept(true);
        setEdits([]);
      }}
      onRevert={(row, column) =>
        setEdits(edits.filter((edit) => edit.row !== row || edit.column !== column))
      }
    />
  );
}
