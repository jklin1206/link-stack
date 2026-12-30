import { Button } from '../../base/Controls';
import { Tooltip } from './Tooltip';

export default function Example() {
  return (
    <Tooltip text="Search everything" keys="⌘K">
      <Button quiet icon="search">
        Search
      </Button>
    </Tooltip>
  );
}

export function OnlyWhenCut() {
  return (
    <Tooltip text="Sourdough with walnuts and figs" whenCut>
      <Button quiet>
        <span
          style={{
            display: 'block',
            maxWidth: 140,
            overflow: 'hidden',
            textOverflow: 'ellipsis',
          }}
        >
          Sourdough with walnuts and figs
        </span>
      </Button>
    </Tooltip>
  );
}
