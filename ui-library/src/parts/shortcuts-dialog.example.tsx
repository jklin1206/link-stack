import { useState } from 'react';
import { Button } from '../ui/Controls';
import { ShortcutsDialog } from '../ui/ShortcutsDialog';

export default function Example() {
  const [isOpen, setOpen] = useState(false);
  return (
    <>
      <Button quiet onClick={() => setOpen(true)}>
        Shortcuts (?)
      </Button>
      <ShortcutsDialog
        open={isOpen}
        onOpenChange={setOpen}
        groups={[
          {
            name: 'List',
            shortcuts: [
              { keys: ['J'], label: 'Next' },
              { keys: ['K'], label: 'Previous' },
              { keys: ['X'], label: 'Choose' },
            ],
          },
          {
            name: 'Anywhere',
            shortcuts: [
              { keys: ['⌘', 'K'], label: 'Search' },
              { keys: ['?'], label: 'This list' },
            ],
          },
        ]}
      />
    </>
  );
}
