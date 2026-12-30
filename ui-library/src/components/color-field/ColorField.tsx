'use client';
import { Field as Base } from '@base-ui/react/field';
import { Popover } from '@base-ui/react/popover';
import { useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from 'react';
import { Icon } from '../../base/Controls';
import { Field, type FieldProps } from '../../base/Field';
import { givesFocusBack } from '../../base/keyboard';
import { usePortal } from '../../base/portal';
import { Tooltip } from '../tooltip/Tooltip';
import './ColorField.css';

export type ColorFieldProps = FieldProps & {
  /** Six digits, such as "#2b59c3". */
  value: string;
  onChange: (value: string) => void;
  /** Colors that are used often, each with a name. */
  saved?: { name: string; value: string }[];
};

/** Reads "#1a2b3c", "1a2b3c" and "#abc". Anything else is not a color. */
export function readColor(text: string) {
  const code = text.trim().replace(/^#/, '').toLowerCase();
  if (/^[0-9a-f]{6}$/.test(code)) return `#${code}`;
  if (/^[0-9a-f]{3}$/.test(code)) return `#${[...code].map((digit) => digit + digit).join('')}`;
  return undefined;
}

/** The hue in degrees. The depth and the light go from 0 to 1. */
type Shade = { hue: number; depth: number; light: number };

function shadeOf(color: string): Shade {
  const [red = 0, green = 0, blue = 0] = [1, 3, 5].map(
    (at) => parseInt(color.slice(at, at + 2), 16) / 255,
  );
  const light = Math.max(red, green, blue);
  const range = light - Math.min(red, green, blue);
  const side = !range
    ? 0
    : light === red
      ? ((green - blue) / range + 6) % 6
      : light === green
        ? (blue - red) / range + 2
        : (red - green) / range + 4;
  return { hue: side * 60, depth: light && range / light, light };
}

const colorOf = ({ hue, depth, light }: Shade) =>
  `#${[5, 3, 1]
    .map((start) => {
      const at = (start + hue / 60) % 6;
      const part = light - light * depth * Math.max(0, Math.min(at, 4 - at, 1));
      return Math.round(part * 255)
        .toString(16)
        .padStart(2, '0');
    })
    .join('')}`;

const share = (value: number) => Math.min(1, Math.max(0, value));
const percent = (value: number) => `${Math.round(value * 100)}%`;

export function ColorField({ value, onChange, saved = [], ...field }: ColorFieldProps) {
  const portal = usePortal();
  const area = useRef<HTMLDivElement>(null);
  const color = readColor(value) ?? '#000000';
  /** Black and grey have no hue of their own, so the last one stays. */
  const [held, setHeld] = useState(() => shadeOf(color));
  let shade = held;
  if (colorOf(held) !== color) {
    const given = shadeOf(color);
    shade = given.depth ? given : { ...given, hue: held.hue };
    setHeld(shade);
  }
  /** What was typed, as long as the app keeps the value that it was typed over. */
  const [draft, setDraft] = useState<{ text: string; over: string; isWrong?: true }>();
  const typed = draft?.over === value ? draft : undefined;
  const [isOpen, setOpen] = useState(false);

  const send = (next: string) => {
    setDraft(undefined);
    if (next !== value) onChange(next);
  };
  const set = (next: Shade) => {
    setHeld(next);
    send(colorOf(next));
  };
  const settle = () => {
    if (!typed) return;
    const read = readColor(typed.text);
    if (read) send(read);
    else setDraft({ ...typed, isWrong: true });
  };
  const aim = ({ clientX, clientY }: PointerEvent) => {
    const box = area.current!.getBoundingClientRect();
    set({
      hue: shade.hue,
      depth: share((clientX - box.left) / box.width),
      light: 1 - share((clientY - box.top) / box.height),
    });
  };
  const steer = (event: KeyboardEvent) => {
    const step = event.shiftKey ? 0.1 : 0.01;
    const by = {
      ArrowLeft: [-step, 0],
      ArrowRight: [step, 0],
      ArrowUp: [0, step],
      ArrowDown: [0, -step],
    }[event.key];
    if (!by) return;
    event.preventDefault();
    set({
      hue: shade.hue,
      depth: share(shade.depth + by[0]!),
      light: share(shade.light + by[1]!),
    });
  };

  return (
    <Field
      {...field}
      problem={typed?.isWrong ? 'Use three or six digits, such as #2b59c3.' : field.problem}
    >
      <Popover.Root open={isOpen && !field.disabled} onOpenChange={setOpen}>
        <div className="part-input part-color">
          <Popover.Trigger
            className="part-swatch"
            disabled={field.disabled}
            aria-label={`Choose ${field.label.toLowerCase()} by eye`}
          >
            <i style={{ background: readColor(typed?.text ?? '') ?? color }} />
            <Icon name="down" />
          </Popover.Trigger>
          <Base.Control
            value={typed?.text ?? color}
            spellCheck={false}
            autoComplete="off"
            onValueChange={(text) => setDraft({ text, over: value })}
            onBlur={settle}
            onKeyDown={(event) => event.key === 'Enter' && settle()}
          />
        </div>
        <Popover.Portal container={portal}>
          <Popover.Positioner className="part-positioner" align="start" sideOffset={8}>
            <Popover.Popup
              ref={givesFocusBack}
              className="part-box part-popup part-color-popup"
              aria-label={field.label}
            >
              <div
                ref={area}
                className="part-area"
                role="slider"
                tabIndex={0}
                aria-label="Depth and light"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={Math.round(shade.depth * 100)}
                aria-valuetext={`Depth ${percent(shade.depth)}, light ${percent(shade.light)}`}
                style={{ backgroundColor: colorOf({ hue: shade.hue, depth: 1, light: 1 }) }}
                onKeyDown={steer}
                onPointerDown={(event) => {
                  if (event.button !== 0) return;
                  event.currentTarget.setPointerCapture(event.pointerId);
                  aim(event);
                }}
                onPointerMove={(event) =>
                  event.currentTarget.hasPointerCapture(event.pointerId) && aim(event)
                }
              >
                <i
                  style={{
                    left: percent(shade.depth),
                    top: percent(1 - shade.light),
                    background: color,
                  }}
                />
              </div>
              <input
                type="range"
                className="part-hue"
                aria-label="Hue"
                min={0}
                max={359}
                value={Math.round(shade.hue)}
                style={
                  { '--part-hue': colorOf({ hue: shade.hue, depth: 1, light: 1 }) } as CSSProperties
                }
                onChange={(event) => set({ ...shade, hue: Number(event.target.value) })}
              />
              {saved.length > 0 && (
                <div className="part-saved" role="group" aria-label="Saved colors">
                  {saved.map((each) => (
                    <Tooltip key={each.name} text={each.name}>
                      <button
                        type="button"
                        aria-label={each.name}
                        aria-pressed={readColor(each.value) === color}
                        style={{ background: each.value }}
                        onClick={() => send(readColor(each.value) ?? color)}
                      />
                    </Tooltip>
                  ))}
                </div>
              )}
            </Popover.Popup>
          </Popover.Positioner>
        </Popover.Portal>
      </Popover.Root>
    </Field>
  );
}
