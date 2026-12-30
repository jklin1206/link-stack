import type { ComponentType, ReactNode } from 'react';
import { Avatar } from '../components/avatar/Avatar';
import { Calendar } from '../components/calendar/Calendar';
import { Button, Icon } from '../base/Controls';
import { DescriptionList } from '../components/description-list/DescriptionList';
import type { IconName } from '../base/icons';
import { IconButton } from '../components/icon-button/IconButton';
import { TextField } from '../components/text-field/TextField';
import '../components/command-palette/CommandPalette.css';
import '../components/dialog/Dialog.css';
import '../components/drawer/Drawer.css';
import '../components/hover-card/HoverCard.css';
import '../components/popover/Popover.css';
import '../components/toast/Toaster.css';
import '../components/tooltip/Tooltip.css';

const Item = ({
  icon,
  name,
  end,
  on,
}: {
  icon?: IconName;
  name: string;
  end?: string;
  on?: true;
}) => (
  <div className="part-item" data-highlighted={on ? '' : undefined}>
    {icon && <Icon name={icon} />}
    {name}
    {end && <span className="part-last">{end}</span>}
  </div>
);
const Popup = ({ className = '', children }: { className?: string; children: ReactNode }) => (
  <div className={`part-box part-popup still ${className}`}>{children}</div>
);
const Actions = () => (
  <Popup>
    <Item on icon="edit" name="Edit" end="E" />
    <Item icon="link" name="Copy link" />
    <Item icon="folder" name="Move to" end="›" />
    <div className="part-rule" />
    <Item icon="trash" name="Delete" />
  </Popup>
);
const Box = ({ title, line, children }: { title: string; line: string; children: ReactNode }) => (
  <div className="part-box part-dialog still">
    <h2>{title}</h2>
    <p className="part-line">{line}</p>
    {children}
  </div>
);

/** Still pictures of the parts that open over the page, because their example is only a button. */
export const thumbs: Record<string, ComponentType> = {
  menu: () => (
    <div className="stack">
      <Button quiet>Actions</Button>
      <Actions />
    </div>
  ),
  'context-menu': Actions,
  'hover-card': () => (
    <Popup className="part-hover-card">
      <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
        <Avatar name="Marta Lindqvist" />
        <strong>Marta Lindqvist</strong>
      </div>
      <DescriptionList
        items={[
          { name: 'Job', value: 'Hut warden' },
          { name: 'Hut', value: 'Grey Ridge' },
        ]}
      />
    </Popup>
  ),
  popover: () => (
    <div className="stack">
      <Button quiet icon="settings">
        Display
      </Button>
      <Popup className="part-popover">
        <strong>Display</strong>
        <span>Prices</span>
        <span>Finished orders</span>
      </Popup>
    </div>
  ),
  tooltip: () => (
    <div className="stack" data-middle="">
      <div className="part-box part-tooltip">Edit</div>
      <IconButton icon="edit" label="Edit" />
    </div>
  ),
  dialog: () => (
    <Box title="Name the list" line="Your team sees this name.">
      <div className="part-body">
        <TextField label="Name" value="Winter gloves" onChange={() => {}} />
      </div>
      <div className="part-foot">
        <Button quiet>Cancel</Button>
        <Button>Create list</Button>
      </div>
    </Box>
  ),
  'confirm-dialog': () => (
    <Box title="Delete Order 4021?" line="Harbor Tooling gets a message. This cannot be undone.">
      <div className="part-foot">
        <Button quiet>Cancel</Button>
        <Button danger>Delete order</Button>
      </div>
    </Box>
  ),
  drawer: () => (
    <div className="part-box part-drawer still">
      <div className="part-head">
        <h2>Order 4021</h2>
        <Icon name="cross" />
      </div>
      <div className="part-body">
        <p>Harbor Tooling</p>
        <p>$1,520, due Jan 21</p>
      </div>
      <div className="part-foot">
        <Button>Send order</Button>
      </div>
    </div>
  ),
  'command-palette': () => (
    <Popup className="part-palette">
      <div className="part-find">
        <Icon name="search" />
        <input readOnly tabIndex={-1} aria-label="Search" placeholder="Search or type a command" />
      </div>
      <div className="part-list">
        <Item on icon="add" name="New order" end="N" />
        <Item icon="agent" name="Ask the agent" />
        <Item icon="truck" name="Suppliers" />
      </div>
    </Popup>
  ),
  toast: () => (
    <div className="part-box part-toast">
      <p className="part-text">Order sent</p>
      <Button quiet>Undo</Button>
      <Icon name="cross" />
    </div>
  ),
  select: () => (
    <Popup>
      <Item name="On delivery" />
      <Item name="15 days" />
      <Item on name="30 days" end="✓" />
      <Item name="60 days" />
    </Popup>
  ),
  'date-field': () => (
    <Popup className="part-popover">
      <Calendar from="2027-01-14" today="2027-01-12" onPick={() => {}} />
    </Popup>
  ),
};
