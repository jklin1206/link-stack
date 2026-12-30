'use client';
import { useEffect, useRef, useState } from 'react';
import { Avatar } from '../avatar/Avatar';
import { Button, Icon, Problem } from '../../base/Controls';
import { dayOf } from '../../base/dates';
import { EmptyState } from '../empty-state/EmptyState';
import { format } from '../format/format';
import { IconButton } from '../icon-button/IconButton';
import { skipsMotion } from '../../base/motion';
import { PickMenu } from '../../base/PickMenu';
import { Skeleton } from '../skeleton/Skeleton';
import { TimePick } from '../snooze-menu/SnoozeMenu';
import { useTasks } from '../../base/useTasks';
import {
  dateAt,
  momentOf,
  quickTimes,
  readLine,
  sayClock,
  sayDayOf,
  type When,
} from '../../base/when';
import './TaskList.css';

export type Task = {
  id: string;
  title: string;
  /** A day such as "2027-01-14", or with a time such as "2027-01-14T10:00". */
  due?: string | undefined;
  done?: boolean;
  who?: { name: string; src?: string };
  /** What it belongs to, such as a deal. */
  about?: { label: string; onOpen?: () => void };
  remind?: boolean;
};

export type TaskListProps = {
  tasks: Task[];
  onToggle: (id: string, done: boolean) => void | Promise<void>;
  /** With it, a line at the top adds a task. */
  onAdd?: (task: { title: string; due?: string }) => void | Promise<void>;
  /** With it, the date can be changed where it stands. */
  onDue?: (id: string, due: string | undefined) => void | Promise<void>;
  onDelete?: (id: string) => void | Promise<void>;
  onOpen?: (id: string) => void;
  loading?: boolean;
  problem?: string | undefined;
  onRetry?: () => void;
  now?: When;
  label?: string;
};

const finishMs = 420;
const hasTime = (due: string) => due.includes('T');
const isLate = (due: string, now: Date) => (hasTime(due) ? dateAt(due) < now : due < dayOf(now));
const sayDue = (due: string, now: Date) =>
  `${sayDayOf(due, now)}${hasTime(due) ? ` ${sayClock(due)}` : ''}`;
const dueOf = (date: Date, withTime: boolean) => (withTime ? momentOf(date) : dayOf(date));

function DueButton({
  task,
  now,
  onDue,
}: {
  task: Task;
  now: Date;
  onDue: ((due: string | undefined) => void) | undefined;
}) {
  const text = task.due ? sayDue(task.due, now) : 'Add date';
  const tone = task.due && !task.done && isLate(task.due, now) ? 'bad' : undefined;
  if (!onDue) {
    return task.due ? (
      <span className="part-task-due" data-tone={tone}>
        {text}
      </span>
    ) : null;
  }
  const quick = quickTimes(now).filter((each) => each.id !== 'later');
  return (
    <PickMenu
      label="Due"
      search={false}
      align="end"
      chosen={[]}
      options={[
        {
          id: 'today',
          label: 'Today',
          hint: now.toLocaleDateString('en-US', { weekday: 'short', day: 'numeric' }),
        },
        ...quick.map((each) => ({
          id: each.id,
          label: each.label,
          hint: each.date.toLocaleDateString('en-US', { weekday: 'short', day: 'numeric' }),
        })),
        ...(task.due ? [{ id: 'none', label: 'No date' }] : []),
      ]}
      onPick={(id) => {
        if (id === 'none') return onDue(undefined);
        const date = id === 'today' ? now : quick.find((each) => each.id === id)?.date;
        if (!date) return;
        const time = task.due && hasTime(task.due) ? task.due.slice(10) : '';
        onDue(`${dayOf(date)}${time}`);
      }}
      foot={(close) => (
        <TimePick
          now={now}
          action="Set"
          onPick={(date) => {
            close();
            onDue(momentOf(date));
          }}
        />
      )}
      trigger={
        <button
          type="button"
          className="part-task-due"
          data-tone={tone}
          data-empty={task.due ? undefined : ''}
          aria-label={`Due date of ${task.title}: ${task.due ? text : 'none'}`}
        >
          {text}
        </button>
      }
    />
  );
}

/** Things to do, by when. Finishing is one press, and it can be taken back. */
export function TaskList({
  tasks,
  onToggle,
  onAdd,
  onDue,
  onDelete,
  onOpen,
  loading,
  problem,
  onRetry,
  now,
  label = 'Tasks',
}: TaskListProps) {
  const [started] = useState(() => new Date());
  const today = now ? new Date(now) : started;
  const [line, setLine] = useState('');
  const [finishing, setFinishing] = useState<string[]>([]);
  const [last, setLast] = useState<Task>();
  const [showsDone, setShowsDone] = useState(false);
  const { isBusy, failure, run } = useTasks({ forgets: true });
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const read = readLine(line, today);
  const add = () => {
    if (!read.title || isBusy('add')) return;
    void run(
      'add',
      () =>
        onAdd!({
          title: read.title,
          ...(read.due && { due: dueOf(read.due, read.hasTime) }),
        }),
      () => setLine(''),
    );
  };

  const toggle = (task: Task) => {
    const done = !task.done;
    const commit = () => {
      setFinishing((old) => old.filter((id) => id !== task.id));
      void run(task.id, () => onToggle(task.id, done));
      setLast(done ? task : undefined);
    };
    // The tick is seen before the row leaves.
    if (!done || skipsMotion()) return commit();
    setFinishing((old) => [...old, task.id]);
    timers.current.push(setTimeout(commit, finishMs));
  };

  const sorted = [...tasks].sort((a, b) => (a.due ?? '9').localeCompare(b.due ?? '9'));
  const open = sorted.filter((task) => !task.done);
  const todayIs = dayOf(today);
  const groups = [
    { name: 'Overdue', tone: 'bad', items: open.filter((t) => t.due && isLate(t.due, today)) },
    {
      name: 'Today',
      items: open.filter((t) => t.due?.slice(0, 10) === todayIs && !isLate(t.due, today)),
    },
    { name: 'Next', items: open.filter((t) => t.due && t.due.slice(0, 10) > todayIs) },
    { name: 'No date', items: open.filter((t) => !t.due) },
  ].filter((group) => group.items.length > 0);
  const done = sorted.filter((task) => task.done);

  const row = (task: Task) => {
    const isTicked = task.done || finishing.includes(task.id);
    return (
      <li key={task.id} data-done={isTicked ? '' : undefined}>
        <button
          type="button"
          role="checkbox"
          className="part-task-check"
          aria-checked={isTicked}
          aria-label={task.title}
          aria-busy={isBusy(task.id)}
          onClick={() => !finishing.includes(task.id) && toggle(task)}
        >
          <span>
            <Icon name="check" />
          </span>
        </button>
        <div className="part-task-body">
          {onOpen ? (
            <button type="button" className="part-task-title" onClick={() => onOpen(task.id)}>
              {task.title}
            </button>
          ) : (
            <span className="part-task-title">{task.title}</span>
          )}
          {(task.about || (task.remind && !task.done)) && (
            <span className="part-task-about">
              {task.about &&
                (task.about.onOpen ? (
                  <button type="button" onClick={task.about.onOpen}>
                    {task.about.label}
                  </button>
                ) : (
                  <span>{task.about.label}</span>
                ))}
              {task.remind && !task.done && (
                <span>
                  <Icon name="bell" />
                  Reminder
                </span>
              )}
            </span>
          )}
          {failure(task.id) && <Problem>{failure(task.id)}</Problem>}
        </div>
        <DueButton
          task={task}
          now={today}
          onDue={
            onDue && !task.done ? (due) => void run(task.id, () => onDue(task.id, due)) : undefined
          }
        />
        {task.who && (
          <Avatar
            name={task.who.name}
            size="small"
            label
            {...(task.who.src && { src: task.who.src })}
          />
        )}
        {onDelete && (
          <IconButton
            icon="trash"
            label={`Delete ${task.title}`}
            onClick={() => void run(task.id, () => onDelete(task.id))}
          />
        )}
      </li>
    );
  };

  return (
    <div className="part-box part-tasks" role="group" aria-label={label}>
      {onAdd && (
        <div className="part-task-add">
          <Icon name="add" />
          <input
            aria-label="Add a task"
            placeholder="Add a task… “call fri 10:00”"
            value={line}
            onChange={(event) => setLine(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter' && !event.nativeEvent.isComposing) add();
              if (event.key === 'Escape') setLine('');
            }}
          />
          {read.due && (
            <span className="part-task-read" role="status">
              <Icon name="calendar" />
              {sayDue(dueOf(read.due, read.hasTime), today)}
            </span>
          )}
          {line && (
            <Button busy={isBusy('add')} disabled={!read.title} onClick={add}>
              Add
            </Button>
          )}
        </div>
      )}
      {failure('add') && <Problem>{failure('add')}</Problem>}
      {loading ? (
        <Skeleton shape="rows" count={5} label="Loading tasks" />
      ) : problem ? (
        <EmptyState icon="warning" title="The tasks did not load" line={problem}>
          {onRetry && (
            <Button quiet icon="retry" onClick={onRetry}>
              Try again
            </Button>
          )}
        </EmptyState>
      ) : (
        <>
          {open.length === 0 && (
            <EmptyState
              icon="check"
              title="Nothing left to do"
              {...(onAdd && { line: 'Add the next task above.' })}
            />
          )}
          {groups.map((group) => (
            <section key={group.name} aria-label={group.name}>
              <h3 data-tone={group.tone}>
                {group.name} <span>{format.count(group.items.length)}</span>
              </h3>
              <ul>{group.items.map(row)}</ul>
            </section>
          ))}
          {done.length > 0 && (
            <section aria-label="Done">
              <button
                type="button"
                className="part-task-done"
                aria-expanded={showsDone}
                onClick={() => setShowsDone(!showsDone)}
              >
                <Icon name={showsDone ? 'down' : 'right'} />
                Done {format.count(done.length)}
              </button>
              {showsDone && <ul>{done.map(row)}</ul>}
            </section>
          )}
        </>
      )}
      {last && tasks.some((task) => task.id === last.id && task.done) && (
        <p className="part-task-undo" role="status">
          <span>Done: {last.title}</span>
          <button
            type="button"
            onClick={() => {
              void run(last.id, () => onToggle(last.id, false));
              setLast(undefined);
            }}
          >
            Undo
          </button>
          <IconButton icon="cross" label="Dismiss" onClick={() => setLast(undefined)} />
        </p>
      )}
    </div>
  );
}
