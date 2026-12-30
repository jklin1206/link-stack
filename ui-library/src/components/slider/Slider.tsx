'use client';
import { Slider as Base } from '@base-ui/react/slider';
import { Field, type FieldProps } from '../../base/Field';
import './Slider.css';

export type SliderProps = Omit<FieldProps, 'name'> & {
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
  /** How the number reads, such as `{ style: 'percent' }`. */
  format?: Intl.NumberFormatOptions;
};

export function Slider({
  value,
  onChange,
  min = 0,
  max = 100,
  step = 1,
  format,
  ...field
}: SliderProps) {
  return (
    <Field {...field} hideLabel isGroup>
      <Base.Root
        className="part-slider"
        {...{ value, min, max, step, format }}
        disabled={field.disabled}
        onValueChange={(next) => onChange(next)}
      >
        <span className="part-label" aria-hidden="true">
          {field.label}
        </span>
        <Base.Value />
        <Base.Control className="part-control">
          <Base.Track className="part-track">
            <Base.Indicator className="part-fill" />
            <Base.Thumb className="part-thumb" aria-label={field.label} />
          </Base.Track>
        </Base.Control>
      </Base.Root>
    </Field>
  );
}
