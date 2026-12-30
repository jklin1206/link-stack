'use client';
import { useEffect, useRef, useState } from 'react';
import { Combobox } from '../combobox/Combobox';
import { Icon } from '../../base/Controls';
import { IconButton } from '../icon-button/IconButton';
import { NumberField } from '../number-field/NumberField';
import { Select } from '../select/Select';
import { TextField } from '../text-field/TextField';
import { format } from '../format/format';
import { Tooltip } from '../tooltip/Tooltip';
import './LineItems.css';

export type LineItem = {
  id: string;
  name: string;
  count: number | null;
  price: number | null;
  /** Such as "hours". It shows under the quantity. */
  unit?: string | undefined;
  /** The id of a tax rate. */
  tax?: string | undefined;
  /** A second line about it. The app sets it, such as from a saved item. */
  note?: string | undefined;
  /** What is wrong with it. It shows under the line. */
  problem?: string | undefined;
};

export type LineItemsProps = {
  items: LineItem[];
  /** Runs on every change. The app keeps the lines and saves them with the rest of the form. */
  onChange: (items: LineItem[]) => void;
  /** Makes an empty line with a new id. */
  onNew: () => LineItem;
  currency?: string;
  /** Under the sum of the lines, such as tax. The last one is the total to pay. */
  sums?: { name: string; amount: number }[];
  /** With these, each line has a tax rate. 0.2 is 20%. */
  taxRates?: { id: string; name: string; rate: number }[];
  /** Things sold often. Choosing one adds a line with its name and price. */
  saved?: { id: string; name: string; price: number; unit?: string; tax?: string; note?: string }[];
  /** Lines can change place, by drag or with the arrow keys on the grip. */
  reorder?: boolean;
  /** The `name` of each line field starts with this, so a list of problems can go there. */
  field?: string;
};

const inputs = 'input:not([type=hidden])';

export function LineItems({
  items,
  onChange,
  onNew,
  currency = 'USD',
  sums,
  taxRates,
  saved,
  reorder,
  field = 'line',
}: LineItemsProps) {
  const root = useRef<HTMLDivElement>(null);
  const next = useRef<{ line: number; input: number }>(undefined);
  const [gone, setGone] = useState<{ item: LineItem; at: number }>();
  const say = (amount: number) => format.number(amount, { style: 'currency', currency });
  const focus = (line: number, input: number) => {
    const row = root.current?.querySelectorAll('[data-line]')[line];
    row?.querySelectorAll<HTMLElement>(inputs)[input]?.focus();
  };
  useEffect(() => {
    if (next.current) focus(next.current.line, next.current.input);
    next.current = undefined;
  });

  const set = (id: string, change: Partial<LineItem>) =>
    onChange(items.map((item) => (item.id === id ? { ...item, ...change } : item)));
  const add = () => {
    next.current = { line: items.length, input: 0 };
    onChange([...items, onNew()]);
  };
  const sum = items.reduce((all, { count, price }) => all + (count ?? 0) * (price ?? 0), 0);
  const [said, setSaid] = useState('');
  const moveTo = (id: string, to: number) => {
    const item = items.find((each) => each.id === id);
    if (!item || to < 0 || to >= items.length) return;
    const rest = items.filter((each) => each !== item);
    onChange([...rest.slice(0, to), item, ...rest.slice(to)]);
    setSaid(`${item.name || 'The line'} is now line ${to + 1} of ${items.length}.`);
  };
  // What the hand holds follows it. The others step aside, and the order changes on release.
  const drag = useRef<{ from: number; to: number; y: number; rows: DOMRect[] }>(undefined);
  const rows = () => [...(root.current?.querySelectorAll<HTMLElement>('[data-line]') ?? [])];
  const drop = (keep: boolean) => {
    const held = drag.current;
    drag.current = undefined;
    for (const row of rows()) {
      row.style.transform = '';
      delete row.dataset['held'];
    }
    if (held && keep && held.to !== held.from) moveTo(items[held.from]!.id, held.to);
  };

  return (
    <div
      ref={root}
      className="part-panel part-lines"
      role="group"
      aria-label="Lines"
      data-tax={taxRates ? '' : undefined}
      data-reorder={reorder ? '' : undefined}
    >
      {items.length > 0 && (
        <div className="part-names" aria-hidden="true">
          {reorder && <i />}
          <span>Item</span>
          <span>Quantity</span>
          <span>Price</span>
          {taxRates && <span>Tax</span>}
          <span>Total</span>
        </div>
      )}
      <ul>
        {items.map((item, line) => {
          const name = item.name || `line ${line + 1}`;
          return (
            <li
              key={item.id}
              data-line
              onKeyDown={(event) => {
                if (event.key !== 'Enter' || !(event.target instanceof HTMLInputElement)) return;
                event.preventDefault();
                const own = [...event.currentTarget.querySelectorAll(inputs)];
                const input = own.indexOf(event.target);
                if (line === items.length - 1) add();
                else focus(line + 1, input);
              }}
            >
              {reorder && (
                <Tooltip text="Drag, or press the arrow keys">
                  <button
                    type="button"
                    className="part-grip"
                    aria-label={`Move ${name}, line ${line + 1} of ${items.length}`}
                    onKeyDown={(event) => {
                      const step = { ArrowUp: -1, ArrowDown: 1 }[event.key];
                      if (event.key === 'Escape') drop(false);
                      if (!step) return;
                      event.preventDefault();
                      const grip = event.currentTarget;
                      moveTo(item.id, line + step);
                      requestAnimationFrame(() => grip.focus());
                    }}
                    onPointerDown={(event) => {
                      if (event.button !== 0) return;
                      event.preventDefault();
                      event.currentTarget.focus();
                      event.currentTarget.setPointerCapture(event.pointerId);
                      drag.current = {
                        from: line,
                        to: line,
                        y: event.clientY,
                        rows: rows().map((row) => row.getBoundingClientRect()),
                      };
                      rows()[line]!.dataset['held'] = '';
                    }}
                    onPointerMove={(event) => {
                      const held = drag.current;
                      if (!held) return;
                      const by = event.clientY - held.y;
                      const own = held.rows[held.from]!;
                      const middle = own.top + own.height / 2 + by;
                      held.to = held.rows.filter(
                        (box, at) => at !== held.from && box.top + box.height / 2 < middle,
                      ).length;
                      rows().forEach((row, at) => {
                        const step =
                          at === held.from
                            ? by
                            : at > held.from && at <= held.to
                              ? -own.height
                              : at < held.from && at >= held.to
                                ? own.height
                                : 0;
                        row.style.transform = step ? `translateY(${step}px)` : '';
                      });
                    }}
                    onPointerUp={() => drop(true)}
                    onPointerCancel={() => drop(false)}
                  >
                    <Icon name="grip" />
                  </button>
                </Tooltip>
              )}
              <TextField
                name={`${field}-${item.id}`}
                hideLabel
                label={`Item of line ${line + 1}`}
                placeholder="What is it?"
                value={item.name}
                onChange={(to) => set(item.id, { name: to })}
                problem={item.problem}
              />
              <NumberField
                hideLabel
                label={`Quantity of ${name}`}
                min={0}
                value={item.count}
                onChange={(count) => set(item.id, { count })}
              />
              <NumberField
                hideLabel
                label={`Price of ${name}`}
                min={0}
                step={0.01}
                format={{ style: 'currency', currency }}
                value={item.price}
                onChange={(price) => set(item.id, { price })}
              />
              {taxRates && (
                <Select
                  hideLabel
                  label={`Tax of ${name}`}
                  options={[
                    { value: '', label: 'No tax' },
                    ...taxRates.map((rate) => ({
                      value: rate.id,
                      label: `${rate.name} ${format.percent(rate.rate)}`,
                    })),
                  ]}
                  value={item.tax ?? ''}
                  onChange={(tax) => set(item.id, { tax: tax || undefined })}
                />
              )}
              <span className="part-line-total">
                {say((item.count ?? 0) * (item.price ?? 0))}
                {item.unit && (
                  <small>
                    {format.number(item.count)} {item.unit}
                  </small>
                )}
              </span>
              <IconButton
                icon="cross"
                label={`Remove ${name}`}
                onClick={() => {
                  setGone({ item, at: line });
                  onChange(items.filter(({ id }) => id !== item.id));
                  root.current?.querySelector<HTMLElement>('.part-add')?.focus();
                }}
              />
            </li>
          );
        })}
      </ul>
      <div className="part-under">
        <button type="button" className="part-add" onClick={add}>
          <Icon name="add" />
          Add line
        </button>
        {saved && (
          <div className="part-saved">
            <Combobox
              hideLabel
              label="Add a saved item"
              placeholder="Add a saved item"
              options={saved.map((each) => ({
                value: each.id,
                label: each.name,
                line: say(each.price) + (each.unit ? ` / ${each.unit}` : ''),
              }))}
              onChange={(id) => {
                const found = saved.find((each) => each.id === id);
                if (!found) return;
                const { id: _, ...rest } = found;
                const empty = items.length === 1 && !items[0]!.name && items[0]!.price === null;
                onChange([...(empty ? [] : items), { ...onNew(), ...rest, count: 1 }]);
              }}
            />
          </div>
        )}
        <span role="status">
          {gone && (
            <>
              {gone.item.name || 'The line'} is removed.{' '}
              <button
                type="button"
                onClick={() => {
                  next.current = { line: gone.at, input: 0 };
                  const isTaken = items.some(({ id }) => id === gone.item.id);
                  const back = isTaken ? { ...gone.item, id: onNew().id } : gone.item;
                  onChange([...items.slice(0, gone.at), back, ...items.slice(gone.at)]);
                  setGone(undefined);
                }}
              >
                Undo
              </button>
            </>
          )}
        </span>
      </div>
      <span className="part-hidden" aria-live="polite">
        {said}
      </span>
      <dl>
        {[{ name: sums ? 'Lines' : 'Total', amount: sum }, ...(sums ?? [])].map((each) => (
          <div key={each.name}>
            <dt>{each.name}</dt>
            <dd>{say(each.amount)}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
