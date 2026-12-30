'use client';
import { Select as Base } from '@base-ui/react/select';
import { useRef, useState } from 'react';
import { Icon } from '../../base/Controls';
import { Field, type FieldProps } from '../../base/Field';
import { usePortal } from '../../base/portal';
import { minutesOf, sayTime, timeOf } from '../../base/times';
import '../select/Select.css';

export type TimeFieldProps = FieldProps & {
  /** 24-hour time, such as "14:30". */
  value?: string | undefined;
  onChange: (value: string) => void;
  /** Minutes between two choices. */
  step?: 15 | 30 | 60;
  from?: string;
  to?: string;
  /**
   * The working spans, such as `[["07:00", "12:00"], ["13:00", "17:00"]]`. Other times are folded
   * behind one entry. Without it: `from` to `to` when one is given, else 7:00 to 20:00.
   */
  hours?: [string, string][];
  /** Times that cannot be chosen, and why when it is known. */
  taken?: { time: string; why?: string }[];
};

/** The value of the entry that opens the folded times. */
const more = 'more';

export function TimeField({
  step = 30,
  from,
  to,
  hours,
  taken = [],
  value,
  onChange,
  ...field
}: TimeFieldProps) {
  const portal = usePortal();
  const [isOpen, setOpen] = useState(false);
  const [isUnfolded, setUnfolded] = useState(false);
  const stays = useRef(false);
  const [first, last] = [minutesOf(from ?? '00:00'), minutesOf(to ?? '23:59')];
  const spans = hours ?? (from || to ? undefined : [['07:00', '20:00'] as const]);
  const isOutside = (minutes: number) =>
    spans !== undefined &&
    !spans.some(([start, end]) => minutes >= minutesOf(start) && minutes <= minutesOf(end));
  const times = Array.from(
    { length: Math.floor((last - first) / step) + 1 },
    (_, at) => first + at * step,
  ).map((minutes) => {
    const busy = taken.find(({ time }) => minutesOf(time) === minutes);
    const outside = isOutside(minutes);
    return {
      value: timeOf(minutes),
      label: sayTime(minutes),
      outside,
      disabled: busy !== undefined,
      line: busy ? (busy.why ?? 'Taken') : outside ? 'Outside working hours' : undefined,
    };
  });
  const isFolded = !isUnfolded && !times.some((time) => time.value === value && time.outside);
  const shown = times.filter((time) => !isFolded || !time.outside);
  const options =
    shown.length < times.length
      ? [...shown, { value: more, label: 'Other times', disabled: false, line: undefined }]
      : shown;
  return (
    <Field {...field} isGroup>
      <Base.Root
        items={options}
        value={value ?? null}
        open={isOpen}
        disabled={field.disabled}
        modal={false}
        onOpenChange={(next, details) => {
          if (stays.current) {
            stays.current = false;
            return details.cancel();
          }
          setOpen(next);
          if (!next) setUnfolded(false);
        }}
        onValueChange={(next) => {
          if (next === more) {
            stays.current = true;
            setUnfolded(true);
          } else if (next !== null) onChange(next);
        }}
      >
        <Base.Trigger className="part-input part-select">
          <Icon name="clock" />
          {/* The value may be a time between two steps, so it is said here. */}
          <Base.Value placeholder="Choose a time">
            {value === undefined ? undefined : () => sayTime(value)}
          </Base.Value>
          <Icon name="down" />
        </Base.Trigger>
        <Base.Portal container={portal}>
          <Base.Positioner
            className="part-positioner"
            sideOffset={6}
            alignItemWithTrigger={false}
            align="start"
          >
            <Base.Popup className="part-box part-popup part-select-popup">
              <Base.List>
                {options.map((option) => (
                  <Base.Item
                    key={option.value}
                    value={option.value}
                    disabled={option.disabled}
                    className="part-item"
                  >
                    <span>
                      <Base.ItemText render={<span />}>{option.label}</Base.ItemText>
                      {option.line && <span className="part-line">{option.line}</span>}
                    </span>
                    <Base.ItemIndicator className="part-last">
                      <Icon name="check" />
                    </Base.ItemIndicator>
                  </Base.Item>
                ))}
              </Base.List>
            </Base.Popup>
          </Base.Positioner>
        </Base.Portal>
      </Base.Root>
    </Field>
  );
}
