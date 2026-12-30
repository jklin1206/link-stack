'use client';
import { Checkbox } from '../checkbox/Checkbox';
import { Button } from '../../base/Controls';
import { Popover } from '../popover/Popover';
import { SegmentedControl } from '../segmented-control/SegmentedControl';
import './ViewOptions.css';

export type ViewOptionsProps = {
  /** `fixed` columns cannot go away, such as the name. */
  columns: { id: string; name: string; fixed?: boolean }[];
  hidden: string[];
  onHidden: (hidden: string[]) => void;
  /** With both, people choose how high a row is. */
  dense?: boolean;
  onDense?: (dense: boolean) => void;
};

/** Keep what the person chooses, so the table is the same tomorrow. */
export function ViewOptions({ columns, hidden, onHidden, dense, onDense }: ViewOptionsProps) {
  return (
    <Popover
      title="View"
      align="end"
      trigger={
        <Button quiet icon="settings">
          View
        </Button>
      }
    >
      <div className="part-box part-view-options">
        {onDense && (
          <SegmentedControl
            label="Height of a row"
            value={dense ? 'low' : 'normal'}
            onChange={(value) => onDense(value === 'low')}
            options={[
              { value: 'normal', label: 'Normal rows' },
              { value: 'low', label: 'Low rows' },
            ]}
          />
        )}
        <div role="group" aria-label="Columns">
          {columns.map(({ id, name, fixed }) => (
            <Checkbox
              key={id}
              label={name}
              checked={!hidden.includes(id)}
              {...(fixed && { disabled: true })}
              onChange={(isShown) =>
                onHidden(isShown ? hidden.filter((other) => other !== id) : [...hidden, id])
              }
            />
          ))}
        </div>
        {hidden.length > 0 && (
          <button type="button" className="part-reset" onClick={() => onHidden([])}>
            Show all
          </button>
        )}
      </div>
    </Popover>
  );
}
