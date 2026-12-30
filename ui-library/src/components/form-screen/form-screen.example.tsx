import { useState } from 'react';
import { ConfirmDialog } from '../confirm-dialog/ConfirmDialog';
import { DateField } from '../date-field/DateField';
import { FormScreen } from './FormScreen';
import { LineItems, type LineItem } from '../line-items/LineItems';
import { Notice } from '../notice/Notice';
import { Select } from '../select/Select';
import { TextArea } from '../text-area/TextArea';
import { TextField } from '../text-field/TextField';
const wait = () => new Promise<void>((done) => setTimeout(done, 500));

const menu = {
  title: 'Harbor Tooling',
  current: 'orders',
  onOpen: () => {},
  groups: [
    {
      items: [
        { id: 'home', label: 'Home', icon: 'home' as const },
        { id: 'orders', label: 'Orders', icon: 'package' as const },
        { id: 'suppliers', label: 'Suppliers', icon: 'truck' as const },
      ],
    },
    {
      name: 'Workspace',
      items: [
        { id: 'people', label: 'People', icon: 'users' as const },
        { id: 'plan', label: 'Plan and bills', icon: 'card' as const },
      ],
    },
  ],
  foot: 'Dana Reyes',
};
const suppliers = ['Harbor Tooling', 'Kestrel Supply', 'Pike & Sons'].map((name) => ({
  value: name,
  label: name,
}));
const empty = { supplier: '', site: '', day: '', note: '' };
const line: LineItem = { id: '1', name: '', count: 1, price: null };

export default function Example() {
  const [draft, setDraft] = useState(empty);
  const [items, setItems] = useState([line]);
  const [isTried, setTried] = useState(false);
  const [isAsking, setAsking] = useState(false);
  const [sent, setSent] = useState('');
  /** What the server refused, until the person changes it. */
  const [refused, setRefused] = useState('');
  const set = (change: Partial<typeof empty>) => setDraft({ ...draft, ...change });
  const isTyped = JSON.stringify([draft, items]) !== JSON.stringify([empty, [line]]);
  const problems = [
    ...(draft.supplier ? [] : [{ name: 'supplier', text: 'Choose a supplier' }]),
    ...(draft.site.trim() ? [] : [{ name: 'site', text: 'Enter where it goes' }]),
    ...(refused && draft.site === refused
      ? [{ name: 'site', text: `${refused} is closed until June` }]
      : []),
  ];
  const problemAt = (name: string) =>
    isTried ? problems.find((problem) => problem.name === name)?.text : undefined;
  const clear = () => {
    setDraft(empty);
    setItems([line]);
    setTried(false);
  };
  return (
    <>
      <FormScreen
        menu={menu}
        title="New order"
        onBack={() => (isTyped ? setAsking(true) : clear())}
        problems={problems}
        isTried={isTried}
        onTry={() => setTried(true)}
        sendLabel="Create order"
        onSend={async () => {
          await wait();
          if (draft.site === 'Dock 9') {
            setRefused(draft.site);
            return false;
          }
          setSent(draft.supplier);
          clear();
        }}
        sections={[
          {
            title: 'Supplier',
            line: 'Who gets the order, and where the goods go.',
            content: (
              <>
                {sent && <Notice tone="ok" title={`The order for ${sent} is made.`} />}
                <Select
                  name="supplier"
                  label="Supplier"
                  options={suppliers}
                  value={draft.supplier}
                  onChange={(supplier) => set({ supplier })}
                  problem={problemAt('supplier')}
                />
                <TextField
                  name="site"
                  label="Deliver to"
                  value={draft.site}
                  onChange={(site) => set({ site })}
                  problem={problemAt('site')}
                />
                <DateField
                  optional
                  label="Needed by"
                  value={draft.day || undefined}
                  onChange={(day) => set({ day })}
                />
              </>
            ),
          },
          {
            title: 'Items',
            line: 'Enter goes to the next line.',
            content: (
              <LineItems
                items={items}
                onChange={setItems}
                onNew={() => ({
                  ...line,
                  id: String(Math.max(0, ...items.map(({ id }) => Number(id))) + 1),
                })}
              />
            ),
          },
          {
            title: 'Note',
            content: (
              <TextArea
                optional
                label="For the supplier"
                value={draft.note}
                onChange={(note) => set({ note })}
              />
            ),
          },
        ]}
      />
      <ConfirmDialog
        open={isAsking}
        onOpenChange={setAsking}
        title="Leave this order?"
        line="What you typed is lost."
        action="Leave"
        onConfirm={clear}
      />
    </>
  );
}
