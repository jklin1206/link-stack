'use client';
import '../../base/keyboard';
import './DayPicker.css';

export type DayPickerProps = {
  /** What happens on these days, for screen readers. */
  label: string;
  /** 0 is Sunday. */
  days: number[];
  onChange: (days: number[]) => void;
  /** The first day of the week. */
  startsOn?: 0 | 1;
};

const names = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export function DayPicker({ label, days, onChange, startsOn = 1 }: DayPickerProps) {
  return (
    <div className="part-box part-day-picker" role="group" aria-label={label}>
      {names.map((_, at) => {
        const day = (at + startsOn) % 7;
        const isOn = days.includes(day);
        return (
          <button
            key={day}
            type="button"
            aria-label={names[day]}
            aria-pressed={isOn}
            onClick={() =>
              onChange(
                isOn ? days.filter((other) => other !== day) : [...days, day].sort((a, b) => a - b),
              )
            }
          >
            {names[day]!.slice(0, 1)}
          </button>
        );
      })}
    </div>
  );
}
