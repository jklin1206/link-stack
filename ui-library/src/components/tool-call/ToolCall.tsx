'use client';
import { useEffect, useState, type ReactNode } from 'react';
import { CodeBlock } from '../code-block/CodeBlock';
import { Icon, Tag } from '../../base/Controls';
import { format, missing } from '../format/format';
import type { IconName } from '../../base/icons';
import { Spinner } from '../spinner/Spinner';
import '../../base/keyboard';
import '../../base/base.css';
import './ToolCall.css';

/** `approval`: it waits for a yes from the person. `waiting`: its turn has not come. */
export type ToolState =
  'waiting' | 'running' | 'done' | 'failed' | 'approval' | 'rejected' | 'stopped';

export type ToolCallProps = {
  /** What it did, such as "Looked up". */
  verb: string;
  /** What it did it to, such as "order #6038". */
  object?: string;
  state?: ToolState;
  /** When it started. While it runs, the line counts the time. */
  startedAt?: Date | string | number;
  /** How long it took. */
  ms?: number | null;
  /** Why it failed, or why it was rejected. */
  error?: string;
  icon?: IconName;
  /** What went in. Objects show as names and values, and lists of objects as a table. */
  input?: unknown;
  /** What came back. */
  output?: unknown;
  /** Names for the fields, such as `{ po_id: 'Order' }`. Without one, the key is written as words. */
  labels?: Record<string, string>;
  /** Your own view of the result, in place of the rows. */
  result?: ReactNode;
  /** Always in view under the line, such as the `Approval` it waits for. */
  children?: ReactNode;
  defaultOpen?: boolean;
};

export type ToolCallsProps = {
  calls: (ToolCallProps & { id: string })[];
  /** The line while it is folded, such as "Checked stock at 3 sites". */
  summary?: string;
  defaultOpen?: boolean;
};

const said: Record<ToolState, string> = {
  waiting: 'Waiting',
  running: 'Running',
  done: 'Done',
  failed: 'Failed',
  approval: 'Needs approval',
  rejected: 'Rejected',
  stopped: 'Stopped',
};

const words = (key: string) => {
  const text = key
    .replace(/([a-z\d])([A-Z])/g, '$1 $2')
    .replace(/[_-]+/g, ' ')
    .trim()
    .toLowerCase();
  return text.charAt(0).toUpperCase() + text.slice(1);
};
const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);
const isEmpty = (value: unknown) =>
  value === undefined || (isRecord(value) && !Object.keys(value).length);

const mostRows = 8;

function Data({
  value,
  labels,
  depth = 0,
}: {
  value: unknown;
  labels?: Record<string, string> | undefined;
  depth?: number;
}): ReactNode {
  const name = (key: string) => labels?.[key] ?? words(key);
  if (value === null || value === undefined || value === '') return missing;
  if (typeof value === 'boolean') return value ? 'Yes' : 'No';
  if (typeof value === 'number') return format.number(value, { useGrouping: value >= 10_000 });
  if (typeof value !== 'object') return String(value);
  if (depth > 1) return <code>{JSON.stringify(value)}</code>;
  if (Array.isArray(value)) {
    if (!value.length) return 'None';
    if (!value.every(isRecord)) return value.map((each) => String(each)).join(', ');
    const keys = [...new Set(value.flatMap((each) => Object.keys(each)))].slice(0, 8);
    const isNumber = (key: string) =>
      value.every((each) => typeof each[key] === 'number' || each[key] === null);
    return (
      // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- The keyboard must reach it to scroll it.
      <div className="part-scroll" role="group" aria-label="Rows" tabIndex={0}>
        <table>
          <thead>
            <tr>
              {keys.map((key) => (
                <th key={key} data-number={isNumber(key) ? '' : undefined}>
                  {name(key)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {value.slice(0, mostRows).map((each, at) => (
              <tr key={at}>
                {keys.map((key) => (
                  <td key={key} data-number={isNumber(key) ? '' : undefined}>
                    <Data value={each[key]} labels={labels} depth={2} />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        {value.length > mostRows && (
          <p>
            {format.plural(value.length - mostRows, { one: '# more row', other: '# more rows' })}
          </p>
        )}
      </div>
    );
  }
  return (
    <dl>
      {Object.entries(value as Record<string, unknown>).map(([key, each]) => (
        <div key={key} data-wide={typeof each === 'object' && each !== null ? '' : undefined}>
          <dt>{name(key)}</dt>
          <dd>
            <Data value={each} labels={labels} depth={depth + 1} />
          </dd>
        </div>
      ))}
    </dl>
  );
}

function Elapsed({ since }: { since: Date | string | number }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  const ms = Math.max(0, now - new Date(since).getTime());
  return ms < 1000 ? null : (
    <span className="part-time">{format.duration(Math.floor(ms / 1000) * 1000)}</span>
  );
}

function Mark({ state, icon }: { state: ToolState; icon?: IconName | undefined }) {
  if (state === 'running') return <Spinner label={said.running} hideLabel />;
  const name: IconName =
    state === 'failed'
      ? 'warning'
      : state === 'approval'
        ? 'shield'
        : state === 'waiting'
          ? 'clock'
          : state === 'rejected'
            ? 'cross'
            : state === 'stopped'
              ? 'stop'
              : (icon ?? 'check');
  return <Icon name={name} />;
}

export function ToolCall({
  verb,
  object,
  state = 'done',
  startedAt,
  ms,
  error,
  icon,
  input,
  output,
  labels,
  result,
  children,
  defaultOpen = false,
}: ToolCallProps) {
  const [isOpen, setOpen] = useState(defaultOpen);
  const [isRaw, setRaw] = useState(false);
  const hasData = !isEmpty(input) || !isEmpty(output) || !!result;
  const line = (
    <>
      <Mark state={state} icon={icon} />
      <span className="part-what">
        {verb} {object && <b>{object}</b>}
      </span>
      {state === 'approval' && <Tag tone="you">{said.approval}</Tag>}
      {(state === 'failed' || state === 'rejected' || state === 'stopped') && (
        <span className="part-state">{said[state]}</span>
      )}
      {state === 'waiting' && <span className="part-time">{said.waiting}</span>}
      {state === 'running' && startedAt !== undefined && <Elapsed since={startedAt} />}
      {state === 'done' && ms !== undefined && ms !== null && (
        <span className="part-time">{format.duration(ms)}</span>
      )}
      {hasData && <Icon name="right" />}
    </>
  );
  return (
    <div className="part-box part-tool" data-state={state}>
      {hasData ? (
        <button
          type="button"
          className="part-line"
          aria-expanded={isOpen}
          onClick={() => setOpen(!isOpen)}
        >
          {line}
        </button>
      ) : (
        <div className="part-line">{line}</div>
      )}
      {error && <p className="part-why">{error}</p>}
      {isOpen && hasData && (
        <div className="part-data">
          {isRaw ? (
            <CodeBlock title="Raw data" code={JSON.stringify({ input, output }, undefined, 2)} />
          ) : (
            <>
              {!isEmpty(input) && (
                <section aria-label="Input">
                  <strong>Input</strong>
                  <Data value={input} labels={labels} />
                </section>
              )}
              {(result || !isEmpty(output)) && (
                <section aria-label="Result">
                  <strong>Result</strong>
                  {result ?? <Data value={output} labels={labels} />}
                </section>
              )}
            </>
          )}
          {(!isEmpty(input) || !isEmpty(output)) && (
            <button
              type="button"
              className="part-raw"
              aria-pressed={isRaw}
              onClick={() => setRaw(!isRaw)}
            >
              {isRaw ? 'Show as rows' : 'Show raw data'}
            </button>
          )}
        </div>
      )}
      {children && <div className="part-more">{children}</div>}
    </div>
  );
}

/** Several calls in a row are one quiet line that opens. A call that needs the person stays in view. */
export function ToolCalls({ calls, summary, defaultOpen = false }: ToolCallsProps) {
  const [isOpen, setOpen] = useState(defaultOpen);
  if (calls.length === 1) return <ToolCall {...calls[0]!} />;
  const needs = calls.filter((call) => call.state === 'approval' || call.children);
  const folded = calls.filter((call) => !needs.includes(call));
  const running = folded.find((call) => call.state === 'running');
  const failed = folded.filter((call) => call.state === 'failed').length;
  const total = folded.reduce((sum, call) => sum + (call.ms ?? 0), 0);
  return (
    <div className="part-box part-tools-run">
      {folded.length > 1 ? (
        <div className="part-box part-tool" data-state={running ? 'running' : 'done'}>
          <button
            type="button"
            className="part-line"
            aria-expanded={isOpen}
            onClick={() => setOpen(!isOpen)}
          >
            {running ? (
              <Spinner label={said.running} hideLabel />
            ) : (
              <Icon name={failed ? 'warning' : 'list'} />
            )}
            <span className="part-what">
              {running ? (
                <>
                  {running.verb} {running.object && <b>{running.object}</b>}
                </>
              ) : (
                (summary ?? format.plural(folded.length, { other: '# steps' }))
              )}
            </span>
            {failed > 0 && <span className="part-state">{failed} failed</span>}
            {running ? (
              <span className="part-time">
                {folded.indexOf(running) + 1} of {folded.length}
              </span>
            ) : (
              total > 0 && <span className="part-time">{format.duration(total)}</span>
            )}
            <Icon name="right" />
          </button>
          {isOpen && (
            <ol>
              {folded.map(({ id, ...call }) => (
                <li key={id}>
                  <ToolCall {...call} />
                </li>
              ))}
            </ol>
          )}
        </div>
      ) : (
        folded.map(({ id, ...call }) => <ToolCall key={id} {...call} />)
      )}
      {needs.map(({ id, ...call }) => (
        <ToolCall key={id} {...call} />
      ))}
    </div>
  );
}
