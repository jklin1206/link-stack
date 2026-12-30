import { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Board, type BoardCard } from '../src/components/board/Board';
import { CommandPalette } from '../src/components/command-palette/CommandPalette';
import { ConfirmDialog } from '../src/components/confirm-dialog/ConfirmDialog';
import { Button } from '../src/base/Controls';
import { Dialog } from '../src/components/dialog/Dialog';
import { Drawer } from '../src/components/drawer/Drawer';
import { Menu } from '../src/components/menu/Menu';
import { PartsProvider } from '../src/base/PartsProvider';
import { SplitButton } from '../src/components/split-button/SplitButton';
import { TextField } from '../src/components/text-field/TextField';
import { Toaster, useToast } from '../src/components/toast/Toaster';
import { Tooltip } from '../src/components/tooltip/Tooltip';
import { Failure } from '../src/base/useTasks';

/** Scenes that only the tests of the layers need. A test ends the waits with `window.finish()`. */
declare global {
  interface Window {
    finish: (ok?: boolean) => void;
  }
}
const later = () =>
  new Promise<void>((done, fail) => {
    window.finish = (ok = true) => (ok ? done() : fail(new Failure('The dock is full.')));
  });

function Messages() {
  const toast = useToast();
  const undo = { label: 'Undo', onPress: () => {} };
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
      <Button quiet onClick={() => toast({ text: 'Loaf order 18 packed', about: '18' })}>
        Packed
      </Button>
      <Button quiet onClick={() => toast({ text: 'Loaf order 18 sent', about: '18' })}>
        Sent
      </Button>
      <Button quiet onClick={() => toast({ text: 'Berth list copied' })}>
        Copy
      </Button>
      <Button quiet onClick={() => toast({ text: 'Rose bed 2 removed', action: undo })}>
        Remove
      </Button>
      <Button
        quiet
        onClick={() =>
          void toast.during(later(), {
            working: 'Saving shelf 4',
            about: 'shelf 4',
            done: () => ({ text: 'Shelf 4 saved' }),
          })
        }
      >
        Save shelf
      </Button>
      {[1, 2, 3, 4].map((at) => (
        <Button key={at} quiet onClick={() => toast({ text: `Crate ${at} weighed` })}>
          Crate {at}
        </Button>
      ))}
    </div>
  );
}

function ToastScene() {
  const [place, setPlace] = useState('orders');
  return (
    <Toaster place={place}>
      <h1>Orders</h1>
      <Messages />
      <Button quiet onClick={() => setPlace(place === 'orders' ? 'berths' : 'orders')}>
        Go elsewhere
      </Button>
      <div style={{ position: 'fixed', right: 16, bottom: 16 }} data-testid="main">
        <Button>Bake all</Button>
      </div>
    </Toaster>
  );
}

function Mounted() {
  const [what, setWhat] = useState<'dialog' | 'drawer'>();
  return (
    <>
      <Button quiet onClick={() => setWhat('dialog')}>
        Mount dialog
      </Button>
      <Button quiet onClick={() => setWhat('drawer')}>
        Mount drawer
      </Button>
      {what === 'dialog' && (
        <Dialog open title="Name the bed" onOpenChange={() => setWhat(undefined)}>
          <TextField label="Name" value="" onChange={() => {}} />
        </Dialog>
      )}
      {what === 'drawer' && (
        <Drawer open title="Bed 2" onOpenChange={() => setWhat(undefined)}>
          Roses
        </Drawer>
      )}
    </>
  );
}

const loaves = Array.from({ length: 40 }, (_, at) => `Loaf ${at + 1}`);
function Long() {
  return (
    <>
      <Dialog
        trigger={<Button>Long list</Button>}
        title="Loaves for Friday"
        line="Everything on the list is baked."
        action={{ label: 'Bake loaves', onPress: () => {} }}
      >
        {loaves.map((each) => (
          <span key={each}>{each}</span>
        ))}
      </Dialog>
      <Drawer
        side="bottom"
        trigger={<Button quiet>Sheet</Button>}
        title="New berth"
        actions={<Button>Add berth</Button>}
      >
        <div style={{ display: 'grid', gap: 16 }}>
          {['Boat', 'Owner', 'Length', 'Draft', 'Arrives', 'Leaves', 'Note'].map((label) => (
            <TextField key={label} label={label} value="" onChange={() => {}} />
          ))}
        </div>
      </Drawer>
    </>
  );
}

function Counting() {
  const [count, setCount] = useState<number>();
  const [sent, setSent] = useState(false);
  useEffect(() => {
    window.finish = () => setCount(84);
  }, []);
  return (
    <>
      <ConfirmDialog
        trigger={<Button quiet>Tell members</Button>}
        title="Send the closing notice?"
        line="Members get it by mail."
        summary={[
          { label: 'To', value: 'Garden members' },
          { label: 'How many', value: count },
        ]}
        ready={count !== undefined}
        reason="Counting the members"
        action="Send notice"
        onConfirm={() => setSent(true)}
      />
      <output>{sent ? 'sent' : ''}</output>
    </>
  );
}

function Returning() {
  const [rows, setRows] = useState(['Rye', 'Spelt', 'Wheat']);
  const [asking, setAsking] = useState<string>();
  const [isPalette, setPalette] = useState(false);
  const [isAbout, setAbout] = useState(false);
  const title = useRef<HTMLHeadingElement>(null);
  const remove = (name: string) => setRows((now) => now.filter((each) => each !== name));
  return (
    <main>
      <h2 ref={title} tabIndex={-1}>
        Flour
      </h2>
      <Button>Order flour</Button>
      <Button quiet onClick={() => setAbout(true)}>
        About
      </Button>
      <ul>
        {rows.map((name) => (
          <li key={name}>
            <Button quiet onClick={() => setAsking(name)}>
              Remove {name}
            </Button>
            <Menu
              trigger={<Button quiet>{name} menu</Button>}
              items={[
                { label: 'Drop', onPress: () => remove(name) },
                { label: 'Reorder', reason: 'The mill is closed until Monday', onPress: () => {} },
              ]}
            />
          </li>
        ))}
      </ul>
      {asking && (
        <ConfirmDialog
          open
          danger
          title={`Remove ${asking}?`}
          line="It cannot be undone."
          action="Remove flour"
          onOpenChange={(open) => !open && setAsking(undefined)}
          onConfirm={() => remove(asking)}
        />
      )}
      <Dialog open={isAbout} onOpenChange={setAbout} title="About flour" returnTo={title}>
        Stone ground.
      </Dialog>
      <CommandPalette
        open={isPalette}
        onOpenChange={setPalette}
        groups={[
          {
            name: 'Do',
            commands: [{ id: 'about', label: 'About flour', onPress: () => setAbout(true) }],
          },
        ]}
      />
    </main>
  );
}

function Small() {
  const [isBusy, setBusy] = useState(false);
  const short = { width: 120, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' };
  return (
    <div style={{ display: 'grid', gap: 12, justifyItems: 'start' }}>
      <Tooltip text="Sourdough with walnuts and figs" whenCut>
        <button type="button" style={short as React.CSSProperties}>
          Sourdough with walnuts and figs
        </button>
      </Tooltip>
      <Tooltip text="Rye" whenCut>
        <button type="button" style={short as React.CSSProperties}>
          Rye
        </button>
      </Tooltip>
      <SplitButton
        label="Send order"
        busy={isBusy}
        onPress={() => setBusy(true)}
        others={[{ label: 'Send later', onPress: () => setBusy(true) }]}
      />
    </div>
  );
}

const jobs: BoardCard[] = [
  { id: 'a', column: 'sow', title: 'Carrots' },
  { id: 'b', column: 'sow', title: 'Leeks' },
  { id: 'c', column: 'grow', title: 'Beans' },
  { id: 'd', column: 'grow', title: 'Squash' },
];
/** The app saves first and gets the new cards a moment later, as with a server. */
function Beds() {
  const [cards, setCards] = useState(jobs);
  return (
    <div style={{ height: 480 }}>
      <Board
        label="Beds"
        columns={[
          { id: 'sow', name: 'Sow' },
          { id: 'grow', name: 'Grow' },
        ]}
        cards={cards}
        onMove={async (id, column, { index }) => {
          await later();
          setTimeout(() => {
            setCards((now) => {
              const card = now.find((each) => each.id === id)!;
              const rest = now.filter((each) => each.id !== id);
              const before = rest.filter((each) => each.column === column)[index];
              const at = before ? rest.indexOf(before) : rest.length;
              return [...rest.slice(0, at), { ...card, column }, ...rest.slice(at)];
            });
          }, 250);
        }}
      />
    </div>
  );
}

function Search() {
  const [isOpen, setOpen] = useState(false);
  const [found, setFound] = useState(['Rose', 'Rosemary', 'Rhubarb']);
  const [isLoading, setLoading] = useState(false);
  const [chosen, setChosen] = useState('');
  return (
    <>
      <Button quiet onClick={() => setOpen(true)}>
        Find a plant
      </Button>
      <output>{chosen}</output>
      <CommandPalette
        open={isOpen}
        onOpenChange={setOpen}
        loading={isLoading}
        onQuery={(query) => {
          if (!query) return;
          setLoading(true);
          setFound([]);
          window.finish = () => {
            setFound(['Rosemary']);
            setLoading(false);
          };
        }}
        groups={[
          {
            name: 'Plants',
            commands: found.map((name) => ({
              id: name,
              label: name,
              onPress: () => setChosen(name),
            })),
          },
        ]}
      />
    </>
  );
}

const scenes = { ToastScene, Mounted, Long, Counting, Returning, Small, Beds, Search };
const Scene = scenes[new URLSearchParams(location.search).get('scene') as keyof typeof scenes];
createRoot(document.getElementById('root')!).render(
  <PartsProvider>
    <Scene />
  </PartsProvider>,
);
