import { useState } from 'react';
import { Tree } from './Tree';

export default function Example() {
  const [open, setOpen] = useState('mills');
  return (
    <Tree
      label="Catalog"
      current={open}
      onOpen={setOpen}
      openAtStart={['tools', 'cutting']}
      nodes={[
        {
          id: 'tools',
          label: 'Tools',
          icon: 'folder',
          children: [
            {
              id: 'cutting',
              label: 'Cutting',
              icon: 'folder',
              children: [
                { id: 'mills', label: 'End mills', icon: 'package' },
                { id: 'drills', label: 'Drills', icon: 'package' },
              ],
            },
            { id: 'holders', label: 'Holders', icon: 'package' },
          ],
        },
        {
          id: 'safety',
          label: 'Safety',
          icon: 'folder',
          children: [{ id: 'gloves', label: 'Gloves', icon: 'package' }],
        },
      ]}
    />
  );
}

export function Files() {
  const [open, setOpen] = useState('q1');
  return (
    <Tree
      files
      label="Files of Harbor Tooling"
      current={open}
      onOpen={setOpen}
      openAtStart={['harbor', 'quotes']}
      nodes={[
        {
          id: 'harbor',
          label: 'Harbor Tooling',
          children: [
            {
              id: 'quotes',
              label: 'Quotes',
              children: [
                { id: 'q1', label: 'Quote 2041.pdf' },
                { id: 'q2', label: 'Quote 2042.pdf' },
              ],
            },
            { id: 'contract', label: 'Contract 2026.pdf' },
          ],
        },
      ]}
    />
  );
}
