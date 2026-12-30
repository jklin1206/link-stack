'use client';
import { useState } from 'react';
import { Avatar } from '../avatar/Avatar';
import { Button, Icon } from '../../base/Controls';
import { Drawer } from '../drawer/Drawer';
import { EmptyState } from '../empty-state/EmptyState';
import { format } from '../format/format';
import { SearchField } from '../search-field/SearchField';
import { Select } from '../select/Select';
import { Skeleton } from '../skeleton/Skeleton';
import { useTasks } from '../../base/useTasks';
import './AuditLog.css';

export type AuditEntry = {
  id: string;
  /** When, as an ISO time. */
  at: string;
  who: { name: string; src?: string };
  /** What they did, such as "changed the price of". */
  action: string;
  /** The thing it was done to. */
  target: string;
  /** The kind of thing, for the filter, such as "Invoice". */
  kind: string;
  from: { place: string; ip: string; device?: string };
  changes?: { field: string; before?: string; after?: string }[];
};

export type AuditLogProps = {
  /** The newest first. */
  entries: AuditEntry[];
  /** Gets the entries that pass the filters. */
  onExport?: (entries: AuditEntry[]) => void | Promise<void>;
  /** How many show before "Show more". */
  step?: number;
  timeZone?: string;
  loading?: boolean;
  problem?: { text: string; onRetry: () => void | Promise<void> };
};

const all = 'all';

export function AuditLog({
  entries,
  onExport,
  step = 50,
  timeZone,
  loading,
  problem,
}: AuditLogProps) {
  const [who, setWho] = useState(all);
  const [kind, setKind] = useState(all);
  const [search, setSearch] = useState('');
  const [count, setCount] = useState(step);
  const [open, setOpen] = useState<AuditEntry>();
  const { isBusy, failure, run } = useTasks({ forgets: true });
  const choices = (values: string[], every: string) => [
    { value: all, label: every },
    ...[...new Set(values)].sort().map((value) => ({ value, label: value })),
  ];
  const term = search.trim().toLowerCase();
  const found = entries.filter(
    (entry) =>
      (who === all || entry.who.name === who) &&
      (kind === all || entry.kind === kind) &&
      (!term ||
        `${entry.who.name} ${entry.action} ${entry.target} ${entry.from.ip} ${entry.from.place}`
          .toLowerCase()
          .includes(term)),
  );
  const at = (time: string, options: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat('en-US', { ...(timeZone && { timeZone }), ...options }).format(
      new Date(time),
    );
  const dayOf = (time: string) =>
    at(time, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
  const days = [...new Set(found.slice(0, count).map((entry) => dayOf(entry.at)))];
  const filter = (apply: () => void) => {
    apply();
    setCount(step);
  };

  return (
    <div className="part-box part-audit">
      <div className="part-audit-bar">
        <SearchField
          placeholder="Search the log"
          value={search}
          count={found.length}
          onChange={(next) => filter(() => setSearch(next))}
        />
        <Select
          hideLabel
          label="Person"
          value={who}
          onChange={(next) => filter(() => setWho(next))}
          options={choices(
            entries.map((entry) => entry.who.name),
            'Everyone',
          )}
        />
        <Select
          hideLabel
          label="Kind"
          value={kind}
          onChange={(next) => filter(() => setKind(next))}
          options={choices(
            entries.map((entry) => entry.kind),
            'Every kind',
          )}
        />
        {onExport && (
          <Button
            quiet
            icon="download"
            busy={isBusy('export')}
            reason={found.length === 0 ? 'Nothing to export' : undefined}
            onClick={() => run('export', () => onExport(found))}
          >
            Export
          </Button>
        )}
      </div>
      {failure('export') && (
        <span className="part-audit-bad" role="alert">
          {failure('export')}
        </span>
      )}
      {problem ? (
        <div className="part-panel part-audit-none" role="alert">
          {problem.text}
          <Button quiet busy={isBusy('retry')} onClick={() => run('retry', problem.onRetry)}>
            Try again
          </Button>
        </div>
      ) : loading ? (
        <Skeleton shape="rows" count={6} label="Loading the log" />
      ) : found.length === 0 ? (
        <EmptyState
          icon="search"
          title={entries.length ? 'No entry fits' : 'Nothing has happened yet'}
        >
          {entries.length > 0 && (
            <Button
              quiet
              onClick={() => {
                setSearch('');
                setWho(all);
                setKind(all);
              }}
            >
              Clear the filters
            </Button>
          )}
        </EmptyState>
      ) : (
        days.map((day) => (
          <section key={day} aria-label={day}>
            <h2>{day}</h2>
            <ul className="part-panel">
              {found
                .slice(0, count)
                .filter((entry) => dayOf(entry.at) === day)
                .map((entry) => (
                  <li key={entry.id}>
                    <button type="button" onClick={() => setOpen(entry)}>
                      <time dateTime={entry.at}>
                        {at(entry.at, { hour: 'numeric', minute: '2-digit' })}
                      </time>
                      <Avatar
                        name={entry.who.name}
                        {...(entry.who.src && { src: entry.who.src })}
                        size="small"
                      />
                      <span className="part-audit-what">
                        <strong>{entry.who.name}</strong> {entry.action}{' '}
                        <strong>{entry.target}</strong>
                      </span>
                      <span className="part-audit-from">{entry.from.place}</span>
                      <Icon name="right" />
                    </button>
                  </li>
                ))}
            </ul>
          </section>
        ))
      )}
      {!loading && !problem && found.length > count && (
        <Button quiet onClick={() => setCount(count + step)}>
          Show more, {format.count(found.length - count)} left
        </Button>
      )}
      <Drawer
        open={open !== undefined}
        onOpenChange={(next) => !next && setOpen(undefined)}
        title={open ? `${open.kind} ${open.target}` : ''}
      >
        {open && (
          <div className="part-box part-audit-one">
            <p>
              <strong>{open.who.name}</strong> {open.action} <strong>{open.target}</strong>
            </p>
            <dl>
              <div>
                <dt>When</dt>
                <dd>{at(open.at, { dateStyle: 'medium', timeStyle: 'long' })}</dd>
              </div>
              <div>
                <dt>Where</dt>
                <dd>{open.from.place}</dd>
              </div>
              <div>
                <dt>IP address</dt>
                <dd>{open.from.ip}</dd>
              </div>
              {open.from.device && (
                <div>
                  <dt>Device</dt>
                  <dd>{open.from.device}</dd>
                </div>
              )}
            </dl>
            {open.changes && (
              <section aria-label="Changes">
                <h3>Changes</h3>
                {open.changes.map((change) => (
                  <div key={change.field} className="part-audit-change">
                    <strong>{change.field}</strong>
                    <span className="part-audit-before">
                      <span>Before</span>
                      {change.before ?? 'Nothing'}
                    </span>
                    <span className="part-audit-after">
                      <span>After</span>
                      {change.after ?? 'Removed'}
                    </span>
                  </div>
                ))}
              </section>
            )}
          </div>
        )}
      </Drawer>
    </div>
  );
}
