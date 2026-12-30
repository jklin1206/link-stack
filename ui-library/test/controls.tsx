import { useState, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import { Button, Tag } from '../src/base/Controls';
import { ButtonGroup } from '../src/components/button-group/ButtonGroup';
import { Checkbox } from '../src/components/checkbox/Checkbox';
import { clientLook } from '../src/base/clientLook';
import { DateField } from '../src/components/date-field/DateField';
import { DayPicker } from '../src/components/day-picker/DayPicker';
import { FilterChips } from '../src/components/filter-chips/FilterChips';
import { NumberField } from '../src/components/number-field/NumberField';
import { PartsProvider } from '../src/base/PartsProvider';
import { RadioGroup } from '../src/components/radio-group/RadioGroup';
import { SearchField } from '../src/components/search-field/SearchField';
import { SegmentedControl } from '../src/components/segmented-control/SegmentedControl';
import { Select } from '../src/components/select/Select';
import { Switch } from '../src/components/switch/Switch';
import { TextArea } from '../src/components/text-area/TextArea';
import { TextField } from '../src/components/text-field/TextField';
import { ToggleButton } from '../src/components/toggle-button/ToggleButton';

// Every control at rest, chosen, wrong, read-only and off, on white, on the page and in a card.
const ask = new URLSearchParams(location.search);
const theme = ask.get('theme') === 'dark' ? 'dark' : 'light';
const accent = ask.get('accent');
const none = () => {};
const sites = ['Dayton', 'Tulsa', 'Reno'].map((name) => ({ value: name, label: name }));

const Card = ({ title, children }: { title: string; children: ReactNode }) => (
  <section
    className="part-panel"
    style={{ padding: 24, display: 'grid', gap: 16, alignContent: 'start' }}
  >
    <h2 style={{ fontSize: 16 }}>{title}</h2>
    {children}
  </section>
);
const Row = ({ children }: { children: ReactNode }) => (
  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>{children}</div>
);

function Controls() {
  const [speed, setSpeed] = useState('fast');
  const [days, setDays] = useState([1, 3]);
  const [chips, setChips] = useState(['late']);
  const [range, setRange] = useState('month');
  return (
    <div
      className="part-box"
      style={{ display: 'grid', gap: 24, padding: 32, background: 'var(--part-side)' }}
    >
      <Row>
        <div style={{ width: 240 }}>
          <SearchField value="" onChange={none} placeholder="Search orders" />
        </div>
        <Button quiet icon="filter">
          Filter
        </Button>
        <ToggleButton label="Only late" pressed onChange={none} />
        <ToggleButton label="Only mine" pressed={false} onChange={none} />
        <SegmentedControl
          label="Period"
          value={range}
          onChange={setRange}
          options={[
            { value: 'week', label: 'Week' },
            { value: 'month', label: 'Month' },
          ]}
        />
        <ButtonGroup
          label="Pages"
          actions={[
            { label: 'Copy', icon: 'copy', onPress: none },
            { label: 'Export', icon: 'download', onPress: none },
          ]}
        />
        <Button quiet>View</Button>
        <Button icon="add">New order</Button>
      </Row>
      <FilterChips
        label="State"
        values={chips}
        onChange={setChips}
        options={[
          { value: 'late', label: 'Late', count: 4 },
          { value: 'open', label: 'Open', count: 18 },
          { value: 'done', label: 'Done', count: 96 },
        ]}
      />
      <div style={{ display: 'grid', gap: 24, gridTemplateColumns: 'repeat(3, minmax(0, 1fr))' }}>
        <Card title="Order">
          <TextField label="Supplier" value="Harbor Tooling" onChange={none} />
          <TextField
            label="Order number"
            value="40"
            onChange={none}
            problem="It has four digits, such as 4021."
          />
          <Select label="Site" options={sites} value="Dayton" onChange={none} />
          <DateField label="Needed by" value="2027-01-28" onChange={none} />
          <Row>
            <Button>Send order</Button>
            <Button quiet>Save draft</Button>
          </Row>
        </Card>
        <Card title="Delivery">
          <RadioGroup
            cards
            label="Speed"
            value={speed}
            onChange={setSpeed}
            options={[
              { value: 'fast', label: 'Fast', line: 'Two days, $48' },
              { value: 'slow', label: 'Standard', line: 'Nine days, free' },
              { value: 'boat', label: 'By sea', line: 'Closed until March', disabled: true },
            ]}
          />
          <Checkbox label="Tell Dana" checked onChange={none} />
          <Checkbox label="Tell Harbor" checked={false} onChange={none} />
          <DayPicker label="Days" days={days} onChange={setDays} />
        </Card>
        <Card title="Settings">
          <Switch label="Morning summary" line="At 7:00" checked onChange={none} />
          <Switch
            label="Late orders"
            line="As soon as one is late"
            checked={false}
            onChange={none}
          />
          <NumberField label="Most without asking" value={500} onChange={none} />
          <TextArea label="Note" value="" onChange={none} placeholder="For the driver" rows={2} />
          <TextField label="Key" value="hb_2217" onChange={none} readOnly />
          <TextField label="Region" value="Ohio" onChange={none} disabled />
          <Row>
            <Button disabled>Send order</Button>
            <Button quiet disabled>
              Save draft
            </Button>
            <Tag tone="ok">Saved</Tag>
          </Row>
        </Card>
      </div>
    </div>
  );
}

createRoot(document.getElementById('root')!).render(
  <PartsProvider theme={theme} {...(accent && { look: clientLook({ accent }) })}>
    <Controls />
  </PartsProvider>,
);
