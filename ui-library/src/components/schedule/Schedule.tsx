'use client';
import { useState } from 'react';
import { Button, Status } from '../../base/Controls';
import { DayPicker } from '../day-picker/DayPicker';
import { SegmentedControl } from '../segmented-control/SegmentedControl';
import { TimeField } from '../time-field/TimeField';
import { useTasks } from '../../base/useTasks';
import './Schedule.css';

export type ScheduleValue = {
  every: 'day' | 'week' | 'month';
  /** For a week. 0 is Sunday. */
  days: number[];
  /** 24-hour time, such as "08:00". */
  time: string;
};

export type ScheduleProps = {
  /** What happens then, such as "Check stock". */
  title: string;
  value: ScheduleValue;
  onSave: (value: ScheduleValue) => void | Promise<void>;
};

const names = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const say = ({ every, days, time }: ScheduleValue) => {
  const [hours = 0, minutes = 0] = time.split(':').map(Number);
  const at = new Date(2000, 0, 1, hours, minutes).toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
  });
  if (every === 'day') return `Every day at ${at}`;
  if (every === 'month') return `On the first of the month at ${at}`;
  if (!days.length) return 'Choose at least one day';
  const list = new Intl.ListFormat('en', { type: 'conjunction' }).format(
    days.map((day) => names[day] ?? ''),
  );
  return `Every ${list} at ${at}`;
};

export function Schedule({ title, value, onSave }: ScheduleProps) {
  const [draft, setDraft] = useState(value);
  const { isBusy, failure, run } = useTasks({ forgets: true });
  const isSame = JSON.stringify(draft) === JSON.stringify(value);
  const isWrong = draft.every === 'week' && !draft.days.length;
  return (
    <div className="part-panel part-schedule">
      <div className="part-top">
        <strong>{title}</strong>
        <SegmentedControl
          label="How often"
          value={draft.every}
          onChange={(every) => setDraft({ ...draft, every: every as ScheduleValue['every'] })}
          options={[
            { value: 'day', label: 'Day' },
            { value: 'week', label: 'Week' },
            { value: 'month', label: 'Month' },
          ]}
        />
      </div>
      <div className="part-body">
        {draft.every === 'week' && (
          <DayPicker
            label="Days"
            days={draft.days}
            onChange={(days) => setDraft({ ...draft, days })}
          />
        )}
        <TimeField
          label="Time"
          value={draft.time}
          onChange={(time) => setDraft({ ...draft, time })}
        />
      </div>
      <div className="part-end">
        <Status problem={failure('save')}>{say(draft)}</Status>
        <Button
          disabled={isSame || isWrong}
          busy={isBusy('save')}
          onClick={() => run('save', () => onSave(draft))}
        >
          Save
        </Button>
      </div>
    </div>
  );
}
