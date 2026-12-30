import { useEffect, useState, type ComponentType } from 'react';
import { AppFrame } from '../src/components/app-frame/AppFrame';
import { BarChart } from '../src/components/bar-chart/BarChart';
import { Board } from '../src/components/board/Board';
import { Button } from '../src/base/Controls';
import { DateField } from '../src/components/date-field/DateField';
import { DayCalendar } from '../src/components/day-calendar/DayCalendar';
import { Dialog } from '../src/components/dialog/Dialog';
import { EdgeStrip } from '../src/components/edge-strip/EdgeStrip';
import { FactList } from '../src/components/fact-list/FactList';
import { LineChart } from '../src/components/line-chart/LineChart';
import { Markdown } from '../src/components/markdown/Markdown';
import { Menu } from '../src/components/menu/Menu';
import { Message } from '../src/components/message/Message';
import { Pagination } from '../src/components/pagination/Pagination';
import { PickButton, PickMenu } from '../src/base/PickMenu';
import { QueueScreen } from '../src/components/queue-screen/QueueScreen';
import { RadioGroup } from '../src/components/radio-group/RadioGroup';
import { SaveBar } from '../src/components/save-bar/SaveBar';
import { Stat } from '../src/components/stat/Stat';
import { Table } from '../src/components/table/Table';
import { Tabs } from '../src/components/tabs/Tabs';
import { TextField } from '../src/components/text-field/TextField';
import { Toaster, useToast } from '../src/components/toast/Toaster';
import { Failure } from '../src/base/useTasks';
import { WeekStrip } from '../src/components/week-strip/WeekStrip';

/* One state for each fault that the builders of round 2 found. */

function Received() {
  const [day, setDay] = useState<string>();
  return (
    <DateField label="Received" value={day} onChange={setDay} max="2027-03-10" today="2027-03-10" />
  );
}

const taken = () => Promise.reject(new Failure('That name is taken.'));

/** The app refuses the change, asks, and gives the focus back to the pressed tab. */
function RefusedTab() {
  const [asked, setAsked] = useState(0);
  const [isOpen, setOpen] = useState(false);
  return (
    <>
      <Tabs
        label="Batch"
        value="dough"
        tabs={[
          { id: 'dough', label: 'Dough' },
          { id: 'oven', label: 'Oven' },
        ]}
        onChange={() => {
          setAsked((count) => count + 1);
          setOpen(true);
        }}
      />
      <Dialog open={isOpen} onOpenChange={setOpen} title="The dough is not weighed" />
      <output>{asked}</output>
    </>
  );
}

function ToastAtPages() {
  const toast = useToast();
  const [page, setPage] = useState(1);
  return (
    <>
      <div style={{ position: 'fixed', insetInline: 0, bottom: 16 }}>
        <Pagination page={page} pageSize={10} total={90} onChange={setPage} />
      </div>
      <Button onClick={() => toast({ text: 'Berth 4 released' })}>Release</Button>
    </>
  );
}

/** A message at the foot of the window says it was sent. */
function SentMessage() {
  const toast = useToast();
  const [sent, setSent] = useState<string>();
  return (
    <div style={{ position: 'fixed', insetInline: 0, bottom: 0 }}>
      <Message
        placeholder="Ask"
        sent={sent}
        onSend={(text) => {
          setSent(text);
          toast({
            text: 'Sent to the vet at the north farm, who answers before noon on weekdays and reads it to whoever is on the lambing shed that week',
          });
        }}
      />
    </div>
  );
}

/** A row low on the page is assigned, where a message would stand on it. */
function ToastAtRow() {
  const toast = useToast();
  return (
    <ul style={{ position: 'fixed', insetInline: 0, bottom: 8 }}>
      {['Kiln 1', 'Kiln 2'].map((kiln) => (
        <li key={kiln} style={{ display: 'flex', justifyContent: 'end', padding: 8 }}>
          <span>{kiln}</span>
          <Button quiet onClick={() => toast({ text: `${kiln} given to Ana` })}>
            Give {kiln} to Ana
          </Button>
        </li>
      ))}
    </ul>
  );
}

function FailedForms() {
  const [name, setName] = useState('');
  const [saved, setSaved] = useState('');
  return (
    <>
      <Dialog
        trigger={<Button quiet>Name it</Button>}
        title="Name"
        action={{ label: 'Create', onPress: taken }}
      >
        <TextField label="Name" value={name} onChange={setName} />
      </Dialog>
      <form>
        <TextField label="Vat" value={saved} onChange={setSaved} />
        <SaveBar count={saved ? 1 : 0} onSave={taken} onDiscard={() => setSaved('')} />
      </form>
    </>
  );
}

const week = [
  '01-28',
  '01-29',
  '02-01',
  '02-02',
  '02-03',
  '02-04',
  '02-05',
  '02-08',
  '02-09',
  '02-10',
  '02-11',
  '02-12',
].map((day) => ({ day: `2027-${day}` }));
function Strip() {
  const [day, setDay] = useState('2027-01-28');
  return (
    <div style={{ width: 320 }}>
      <WeekStrip days={week} value={day} onChange={setDay} today="2027-01-28" />
    </div>
  );
}

const menu = {
  title: 'Allotments',
  current: 'plots',
  onOpen: () => {},
  groups: [{ items: [{ id: 'plots', label: 'Plots' }] }],
};

/** The queue is empty until the orders load. */
function FirstItem() {
  const [items, setItems] = useState<string[]>([]);
  const [opened, setOpened] = useState('');
  return (
    <>
      <Button onClick={() => setItems(['one'])}>Load</Button>
      <output>{opened}</output>
      <div style={{ height: 600 }}>
        <QueueScreen
          menu={menu}
          title="Seedlings"
          tabs={[
            {
              id: 'mine',
              label: 'Mine',
              groups: [
                {
                  name: 'Your move',
                  items: items.map((id) => ({
                    id,
                    name: id,
                    status: 'Ready',
                    tone: 'you' as const,
                    value: '1',
                    action: { label: 'Send' },
                  })),
                },
              ],
            },
          ]}
          onOpen={() => {}}
          onAction={(id) => setOpened(`sent ${id}`)}
        />
      </div>
    </>
  );
}

/** The row, and so the button that opened the list, goes away with the choice. */
function PickedAway() {
  const [isThere, setThere] = useState(true);
  const [back, setBack] = useState<HTMLButtonElement | null>(null);
  return (
    <>
      {isThere && (
        <PickMenu
          label="Move to"
          chosen={[]}
          options={[{ id: 'shed', label: 'Shed' }]}
          onPick={() => setThere(false)}
          trigger={<PickButton label="Move to">Bench</PickButton>}
          returnTo={{ current: back }}
        />
      )}
      <Button quiet>Nearest</Button>
      <div style={{ marginTop: 200 }}>
        <Button ref={setBack} quiet>
          All benches
        </Button>
      </div>
    </>
  );
}

function RefusedFile() {
  return (
    <Message
      placeholder="Ask"
      onSend={() => {}}
      onRetryAttachment={() => {}}
      attachments={[
        { id: '1', name: 'plan.exe', problem: 'This type of file is not taken.', final: true },
        { id: '2', name: 'plan.pdf', problem: 'The upload stopped.' },
      ]}
    />
  );
}

const table = `| Bed | Crop | Sown | Picked | Kilos |
| --- | --- | --- | --- | ---: |
| North wall | Runner beans | April | August | 14 |`;

/** A menu is open when the place changes. */
function MenuWhileGoing() {
  const [current, setCurrent] = useState('plots');
  const [isArmed, setArmed] = useState(false);
  useEffect(() => {
    if (!isArmed) return;
    const timer = setTimeout(() => setCurrent('sheds'), 300);
    return () => clearTimeout(timer);
  }, [isArmed]);
  return (
    <div style={{ height: 400 }}>
      <AppFrame menu={{ ...menu, current }}>
        <h1>{current}</h1>
        <Button onClick={() => setArmed(true)}>Go later</Button>
        <Menu
          trigger={<Button quiet>More</Button>}
          items={[{ label: 'Print', onPress: () => {} }]}
        />
      </AppFrame>
    </div>
  );
}

function TouchLinks() {
  return (
    <>
      <Table
        label="Beds"
        rows={[{ id: '1', name: 'North wall' }]}
        idOf={(row) => row.id}
        nameOf={(row) => row.name}
        columns={[{ id: 'name', name: 'Bed', cell: (row) => row.name }]}
        href={(row) => `#bed-${row.id}`}
      />
      <Stat label="Kilos" value="14" href="#kilos" />
      <div style={{ marginTop: 24 }}>
        <FactList facts={[{ id: 'holder', label: 'Holder', value: 'Ana Duarte', href: '#ana' }]} />
      </div>
    </>
  );
}

const dates = Array.from({ length: 14 }, (_, at) => `September ${at + 17}, 2027`);
const counts = dates.map((_, at) => at + 3);
function LongDates() {
  return (
    <div style={{ width: 280 }}>
      <BarChart
        title="Loaves"
        labels={dates}
        series={[{ name: 'Loaves', values: counts }]}
        overTime
      />
      <LineChart title="Rolls" labels={dates} series={[{ name: 'Rolls', values: counts }]} />
    </div>
  );
}

/** The app takes a moment to save the move, so the card is busy when the menu closes. */
function SlowBoard() {
  const [column, setColumn] = useState('new');
  return (
    <div style={{ width: 900 }}>
      <Board
        label="Repairs"
        columns={[
          { id: 'new', name: 'New' },
          { id: 'bench', name: 'On the bench' },
        ]}
        cards={[{ id: '1', column, title: 'Cello bridge' }]}
        onMove={(_, to) =>
          new Promise<void>((done) =>
            setTimeout(() => {
              setColumn(to);
              done();
            }, 600),
          )
        }
      />
    </div>
  );
}

export const roundStates: Record<string, ComponentType> = {
  received: Received,
  'refused-tab': RefusedTab,
  'toast-pages': () => (
    <Toaster>
      <ToastAtPages />
    </Toaster>
  ),
  'toast-row': () => (
    <Toaster>
      <ToastAtRow />
    </Toaster>
  ),
  'failed-forms': FailedForms,
  strip: Strip,
  'first-item': FirstItem,
  'picked-away': PickedAway,
  'refused-file': RefusedFile,
  'wide-markdown': () => <Markdown text={table} />,
  'menu-while-going': MenuWhileGoing,
  'touch-links': TouchLinks,
  'long-dates': LongDates,
  'slow-board': SlowBoard,
  'free-day': () => (
    <div style={{ height: 600 }}>
      <DayCalendar
        label="Rounds"
        view="week"
        people={[{ id: 'ivo', name: 'Ivo Marsh' }]}
        events={[
          {
            id: '1',
            person: 'ivo',
            day: '2027-01-15',
            start: '09:00',
            minutes: 60,
            title: 'Hive 3',
          },
        ]}
        day="2027-01-12"
      />
    </div>
  ),
  'toast-sent': () => (
    <Toaster>
      <SentMessage />
    </Toaster>
  ),
  'plain-radios': () => (
    <RadioGroup
      label="Glaze"
      value="ash"
      onChange={() => {}}
      options={['ash', 'salt', 'slip'].map((value) => ({ value, label: value }))}
    />
  ),
  'narrow-strip': () => (
    <div style={{ width: 300 }}>
      <EdgeStrip aria-label="Boats">
        {['Kittiwake of Stromness', 'Marigold of Lerwick', 'Northern Dawn', 'Selkie'].map(
          (boat) => (
            <Button key={boat} quiet>
              {boat}
            </Button>
          ),
        )}
      </EdgeStrip>
    </div>
  ),
  'calendar-loading': () => (
    <DayCalendar label="Rounds" people={[]} events={[]} day="2027-01-14" loading />
  ),
};
