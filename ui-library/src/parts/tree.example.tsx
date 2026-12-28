import { useState } from 'react';
import { Tree } from '../ui/Tree';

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
