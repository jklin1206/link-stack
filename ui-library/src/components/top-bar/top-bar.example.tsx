import { Button } from '../../base/Controls';
import { IconButton } from '../icon-button/IconButton';
import { TopBar } from './TopBar';

export default function Example() {
  return (
    <TopBar title="Orders">
      <IconButton icon="search" label="Search" />
      <Button icon="add">New order</Button>
    </TopBar>
  );
}

export function WithALongTitle() {
  return (
    <TopBar
      title="Winter stock count, Dayton warehouse"
      lead="142 of 380 shelves counted. Started on Monday by Ana Ruiz."
      start={<IconButton icon="left" label="Back to counts" />}
    >
      <Button quiet>Share</Button>
      <Button>Finish count</Button>
    </TopBar>
  );
}

export function WithAWayBack() {
  return (
    <TopBar title="Order 4021" start={<IconButton icon="left" label="Back to orders" />}>
      <Button>Send</Button>
    </TopBar>
  );
}
