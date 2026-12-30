'use client';
import { useState } from 'react';
import { Button, Icon, Problem } from '../../base/Controls';
import { dayOf } from '../../base/dates';
import { format } from '../format/format';
import type { IconName } from '../../base/icons';
import { PickButton, PickMenu } from '../../base/PickMenu';
import { readDay } from '../../base/readDay';
import { useTasks } from '../../base/useTasks';
import { at, sayMoment, type When } from '../../base/when';
import './ActivityComposer.css';

export type ActivityKind = 'note' | 'call' | 'meeting' | 'email' | 'task';

export type NewActivity = {
  kind: ActivityKind;
  text: string;
  /** The subject of an email, a meeting or a task. */
  title?: string;
  /** When a meeting is, or when a task is due. */
  at?: Date;
  /** How long a call or a meeting took. */
  minutes?: number;
  outcome?: string;
  /** Tell the person when a task is due. */
  remind?: boolean;
};

export const activityKinds: Record<ActivityKind, { label: string; icon: IconName }> = {
  note: { label: 'Note', icon: 'edit' },
  call: { label: 'Call', icon: 'phone' },
  meeting: { label: 'Meeting', icon: 'calendar' },
  email: { label: 'Email', icon: 'mail' },
  task: { label: 'Task', icon: 'check' },
};

export type ActivityComposerProps = {
  /** Add it to the list. A rejected promise keeps what was typed. */
  onAdd: (activity: NewActivity) => void | Promise<void>;
  kinds?: ActivityKind[];
  outcomes?: string[];
  now?: When;
  /** Who an email goes to. With it, the part says so before the press, and counts them. */
  recipients?: string[];
};

type Fields = { title: string; text: string; day: string; time: string; minutes: string };
const blank: Fields = { title: '', text: '', day: '', time: '09:00', minutes: '' };

/** Writes down what happened: a note, a call, a meeting, an email or a task. */
export function ActivityComposer({
  onAdd,
  kinds = ['note', 'call', 'meeting', 'email', 'task'],
  outcomes = ['Connected', 'Left a voicemail', 'No answer', 'Wrong number'],
  now,
  recipients = [],
}: ActivityComposerProps) {
  const [kind, setKind] = useState<ActivityKind>(kinds[0] ?? 'note');
  // Each kind keeps its own text, so a look at another kind loses nothing.
  const [all, setAll] = useState<Partial<Record<ActivityKind, Fields>>>({});
  const [outcome, setOutcome] = useState(outcomes[0] ?? '');
  const [remind, setRemind] = useState(true);
  const [started] = useState(() => new Date());
  const from = now ? new Date(now) : started;
  const { isBusy, failure, run } = useTasks({ forgets: true });
  const fields = all[kind] ?? blank;
  const set = (change: Partial<Fields>) =>
    setAll((old) => ({ ...old, [kind]: { ...(old[kind] ?? blank), ...change } }));

  const needsDay = kind === 'meeting' || kind === 'task';
  const needsTitle = kind === 'email' || kind === 'meeting' || kind === 'task';
  const day = fields.day ? readDay(fields.day, dayOf(from)) : undefined;
  const [hours = 9, minute = 0] = fields.time.split(':').map(Number);
  const date = day ? at(day, hours, minute) : undefined;
  const missing =
    fields.day && needsDay && !date
      ? 'That day is not understood'
      : kind === 'meeting' && !date
        ? 'Add the day of the meeting'
        : needsTitle && !fields.title.trim()
          ? `Add ${kind === 'email' ? 'a subject' : 'a title'}`
          : !needsTitle && kind !== 'call' && !fields.text.trim()
            ? 'Write the note first'
            : undefined;

  const add = () => {
    if (missing || isBusy('add')) return;
    const activity: NewActivity = {
      kind,
      text: fields.text.trim(),
      ...(needsTitle && { title: fields.title.trim() }),
      ...(needsDay && date && { at: date }),
      ...((kind === 'call' || kind === 'meeting') &&
        Number(fields.minutes) > 0 && { minutes: Number(fields.minutes) }),
      ...(kind === 'call' && { outcome }),
      ...(kind === 'task' && date && { remind }),
    };
    void run(
      'add',
      () => onAdd(activity),
      () => setAll((old) => ({ ...old, [kind]: blank })),
    );
  };

  const words = {
    note: 'Write a note',
    call: 'What was said?',
    meeting: 'Agenda or notes',
    email: 'Write the email',
    task: 'Details, if any',
  }[kind];

  return (
    <div
      className="part-box part-composer"
      onKeyDown={(event) => {
        if (event.key !== 'Enter' || !(event.metaKey || event.ctrlKey)) return;
        event.preventDefault();
        add();
      }}
    >
      <div className="part-composer-kinds" role="group" aria-label="Kind">
        {kinds.map((each) => (
          <button
            key={each}
            type="button"
            aria-pressed={kind === each}
            onClick={() => setKind(each)}
          >
            <Icon name={activityKinds[each].icon} />
            {activityKinds[each].label}
          </button>
        ))}
      </div>
      {needsTitle && (
        <input
          className="part-composer-title"
          aria-label={kind === 'email' ? 'Subject' : 'Title'}
          placeholder={
            kind === 'email' ? 'Subject' : kind === 'meeting' ? 'Meeting about…' : 'What to do'
          }
          value={fields.title}
          onChange={(event) => set({ title: event.target.value })}
        />
      )}
      <textarea
        className="part-soft-edge"
        rows={1}
        aria-label={words}
        placeholder={words}
        value={fields.text}
        readOnly={isBusy('add')}
        onChange={(event) => set({ text: event.target.value })}
      />
      {kind === 'email' && recipients.length > 0 && (
        <p className="part-composer-to">Sends one email to {format.list(recipients)}.</p>
      )}
      {failure('add') && <Problem>{failure('add')} What you wrote is still here.</Problem>}
      <div className="part-composer-foot">
        {needsDay && (
          <>
            <input
              className="part-composer-day"
              aria-label={kind === 'task' ? 'Due' : 'Day'}
              placeholder={kind === 'task' ? 'Due: tomorrow' : 'Day: fri'}
              value={fields.day}
              onChange={(event) => set({ day: event.target.value })}
            />
            <input
              className="part-composer-time"
              type="time"
              aria-label="Time"
              value={fields.time}
              onChange={(event) => set({ time: event.target.value })}
            />
          </>
        )}
        {(kind === 'call' || kind === 'meeting') && (
          <label className="part-composer-minutes">
            <input
              inputMode="numeric"
              aria-label="Duration in minutes"
              placeholder="0"
              value={fields.minutes}
              onChange={(event) => set({ minutes: event.target.value.replace(/\D/g, '') })}
            />
            min
          </label>
        )}
        {kind === 'call' && (
          <PickMenu
            label="Outcome"
            search={false}
            chosen={[outcome]}
            onPick={setOutcome}
            options={outcomes.map((each) => ({ id: each, label: each }))}
            trigger={
              <PickButton label="Outcome" mark={<Icon name="down" />}>
                {outcome}
              </PickButton>
            }
          />
        )}
        {kind === 'task' && date && (
          <label className="part-composer-remind">
            <input type="checkbox" checked={remind} onChange={() => setRemind(!remind)} />
            Remind me
          </label>
        )}
        <span className="part-composer-read" role="status">
          {date && needsDay ? sayMoment(date, from) : ''}
        </span>
        <Button reason={missing} busy={isBusy('add')} onClick={add}>
          {kind === 'note'
            ? 'Add note'
            : kind === 'task'
              ? 'Add task'
              : kind === 'email'
                ? recipients.length
                  ? `Send to ${format.plural(recipients.length, { one: '# person', other: '# people' })}`
                  : 'Send email'
                : `Log ${kind}`}
        </Button>
      </div>
    </div>
  );
}
