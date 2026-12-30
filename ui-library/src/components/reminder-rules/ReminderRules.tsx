'use client';
import { useState } from 'react';
import { Button, Icon, Problem } from '../../base/Controls';
import { sayDay, type Day } from '../../base/dates';
import { EmptyState } from '../empty-state/EmptyState';
import { format } from '../format/format';
import { NumberField } from '../number-field/NumberField';
import { Select } from '../select/Select';
import { Switch } from '../switch/Switch';
import { TextArea } from '../text-area/TextArea';
import { TextField } from '../text-field/TextField';
import { useTasks } from '../../base/useTasks';
import './ReminderRules.css';

export type ReminderRule = {
  id: string;
  /** Days from the due date. Negative is before it. */
  days: number;
  on: boolean;
  subject: string;
  /** May hold {customer}, {number}, {amount} and {due}. */
  text: string;
};

export type ReminderRulesProps = {
  rules: ReminderRule[];
  /** Gets all rules. With a promise, the wait and a failure show on the rule. */
  onChange: (rules: ReminderRule[]) => void | Promise<void>;
  /** What the preview fills in. */
  sample: { customer: string; number: string; amount: string; due: string };
  /** What goes out next, the soonest first. */
  next?: { id: string; day: Day; customer: string; about: string; rule: string }[];
};

const whenOf = (days: number) =>
  days === 0
    ? 'On the due date'
    : `${format.plural(Math.abs(days), { one: '# day', other: '# days' })} ${days < 0 ? 'before' : 'after'}`;

const fill = (text: string, sample: ReminderRulesProps['sample']) =>
  text.replace(/\{(customer|number|amount|due)\}/g, (_, key: keyof typeof sample) => sample[key]);

export function ReminderRules({ rules, onChange, sample, next }: ReminderRulesProps) {
  const [draft, setDraft] = useState<ReminderRule>();
  const [isTried, setTried] = useState(false);
  const [gone, setGone] = useState<ReminderRule>();
  const { isBusy, failure, run } = useTasks({ forgets: true });
  const isNew = draft && !rules.some((rule) => rule.id === draft.id);
  const shown = [...rules, ...(isNew ? [draft] : [])].sort((a, b) => a.days - b.days);
  const put = (rule: ReminderRule) =>
    rules.some((each) => each.id === rule.id)
      ? rules.map((each) => (each.id === rule.id ? rule : each))
      : [...rules, rule];
  const open = (rule: ReminderRule) => {
    setDraft(rule);
    setTried(false);
  };
  const save = () => {
    setTried(true);
    if (!draft || !draft.subject.trim() || !draft.text.trim()) return;
    void run(
      draft.id,
      () => onChange(put(draft)),
      () => setDraft(undefined),
    );
  };

  return (
    <div className="part-box part-reminders">
      {shown.length === 0 ? (
        <EmptyState
          icon="bell"
          title="No reminders"
          line="Add one, and late invoices are chased for you."
        />
      ) : (
        <ol aria-label="Reminders">
          {shown.map((rule) => {
            const isOpen = draft?.id === rule.id;
            const view = isOpen ? draft : rule;
            return (
              <li
                key={rule.id}
                data-off={!rule.on || undefined}
                data-due={rule.days === 0 || undefined}
              >
                <span className="part-rem-when">{whenOf(view.days)}</span>
                <div className="part-panel part-rem-rule">
                  <div className="part-rem-head">
                    <div>
                      <strong>{fill(view.subject, sample) || 'New reminder'}</strong>
                      {!isOpen && <span>{fill(rule.text, sample)}</span>}
                    </div>
                    {!isOpen && (
                      <Button
                        quiet
                        aria-label={`Edit the reminder ${whenOf(rule.days).toLowerCase()}`}
                        onClick={() => open(rule)}
                      >
                        Edit
                      </Button>
                    )}
                    <Switch
                      hideLabel
                      label={`Send ${whenOf(rule.days).toLowerCase()}`}
                      checked={rule.on}
                      onChange={(on) => onChange(put({ ...rule, on }))}
                    />
                  </div>
                  {isOpen && (
                    <form
                      className="part-rem-edit"
                      noValidate
                      onSubmit={(event) => {
                        event.preventDefault();
                        save();
                      }}
                    >
                      <div className="part-rem-fields">
                        <div className="part-rem-time">
                          <NumberField
                            label="Days"
                            min={0}
                            max={180}
                            value={Math.abs(draft.days)}
                            onChange={(days) =>
                              setDraft({ ...draft, days: (days ?? 0) * (draft.days < 0 ? -1 : 1) })
                            }
                          />
                          <Select
                            label="When"
                            value={draft.days < 0 ? 'before' : 'after'}
                            onChange={(side) =>
                              setDraft({
                                ...draft,
                                days: Math.abs(draft.days) * (side === 'before' ? -1 : 1),
                              })
                            }
                            options={[
                              { value: 'before', label: 'Before due' },
                              { value: 'after', label: 'After due' },
                            ]}
                          />
                        </div>
                        <TextField
                          label="Subject"
                          value={draft.subject}
                          onChange={(subject) => setDraft({ ...draft, subject })}
                          problem={isTried && !draft.subject.trim() ? 'Type a subject.' : undefined}
                        />
                        <TextArea
                          label="Message"
                          rows={5}
                          hint="{customer}, {number}, {amount} and {due} are filled in."
                          value={draft.text}
                          onChange={(text) => setDraft({ ...draft, text })}
                          problem={isTried && !draft.text.trim() ? 'Type a message.' : undefined}
                        />
                      </div>
                      <section className="part-rem-preview" aria-label="Preview">
                        <span>Preview for {sample.customer}</span>
                        <strong>{fill(draft.subject, sample)}</strong>
                        <p>{fill(draft.text, sample)}</p>
                      </section>
                      <div className="part-rem-foot">
                        {!isNew && (
                          <Button
                            quiet
                            icon="trash"
                            onClick={() => {
                              void run(
                                draft.id,
                                () => onChange(rules.filter(({ id }) => id !== draft.id)),
                                () => {
                                  setGone(rule);
                                  setDraft(undefined);
                                },
                              );
                            }}
                          >
                            Delete
                          </Button>
                        )}
                        <Button quiet onClick={() => setDraft(undefined)}>
                          Cancel
                        </Button>
                        <Button type="submit" busy={isBusy(draft.id)}>
                          Save reminder
                        </Button>
                      </div>
                    </form>
                  )}
                  {failure(rule.id) && <Problem>{failure(rule.id)}</Problem>}
                </div>
              </li>
            );
          })}
        </ol>
      )}
      <div className="part-rem-add">
        <Button
          quiet
          icon="add"
          onClick={() =>
            open({
              id: `r${Date.now().toString(36)}`,
              days: Math.max(0, ...rules.map((rule) => rule.days)) + 7,
              on: true,
              subject: '',
              text: 'Hello {customer}, invoice {number} for {amount} was due {due}.',
            })
          }
        >
          Add reminder
        </Button>
        <span role="status">
          {gone && (
            <>
              Reminder deleted.{' '}
              <button
                type="button"
                onClick={() => {
                  void onChange([...rules, gone]);
                  setGone(undefined);
                }}
              >
                Undo
              </button>
            </>
          )}
        </span>
      </div>
      {next && (
        <section aria-label="Goes out next" className="part-rem-next">
          <h2>Goes out next</h2>
          {next.length === 0 ? (
            <p>Nothing is planned.</p>
          ) : (
            <ul>
              {next.map((each) => (
                <li key={each.id}>
                  <span className="part-rem-day">
                    <Icon name="calendar" />
                    {sayDay(each.day, { year: undefined, weekday: 'short' })}
                  </span>
                  <strong>{each.customer}</strong>
                  <span>{each.about}</span>
                  <span>{each.rule}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
    </div>
  );
}
