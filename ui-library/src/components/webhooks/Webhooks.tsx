'use client';
import { useState } from 'react';
import { Checkbox } from '../checkbox/Checkbox';
import { CodeBlock } from '../code-block/CodeBlock';
import { ConfirmDialog } from '../confirm-dialog/ConfirmDialog';
import { Button, Icon, Tag } from '../../base/Controls';
import { CopyButton } from '../copy-button/CopyButton';
import { Dialog } from '../dialog/Dialog';
import { Drawer } from '../drawer/Drawer';
import { EmptyState } from '../empty-state/EmptyState';
import { IconButton } from '../icon-button/IconButton';
import { Skeleton } from '../skeleton/Skeleton';
import { Switch } from '../switch/Switch';
import { TextField } from '../text-field/TextField';
import { Failure, useTasks } from '../../base/useTasks';
import './Webhooks.css';

export type Endpoint = { id: string; url: string; events: string[]; on: boolean };
export type Delivery = {
  id: string;
  endpoint: string;
  event: string;
  /** Such as "Jan 14, 9:02 AM". */
  at: string;
  /** What came back. `null` for no answer. */
  status: number | null;
  /** How long it took, in ms. */
  ms?: number;
  request: string;
  response: string;
};

export type WebhooksProps = {
  endpoints: Endpoint[];
  /** The events that can be sent, such as "invoice.paid". */
  events: { id: string; line?: string }[];
  /** The newest first. */
  deliveries: Delivery[];
  /** Makes an endpoint and gives its signing secret, which shows this one time. */
  onCreate: (url: string, events: string[]) => Promise<string>;
  onToggle: (id: string, on: boolean) => void | Promise<void>;
  onRemove: (id: string) => void | Promise<void>;
  onRetry: (deliveryId: string) => void | Promise<void>;
  loading?: boolean;
  problem?: { text: string; onRetry: () => void | Promise<void> };
};

const isFine = (status: number | null) => status !== null && status >= 200 && status < 300;

const answer = (status: number | null) => (status === null ? 'No answer' : String(status));

export function Webhooks({
  endpoints,
  events,
  deliveries,
  onCreate,
  onToggle,
  onRemove,
  onRetry,
  loading,
  problem,
}: WebhooksProps) {
  const [isAdding, setAdding] = useState(false);
  const [url, setUrl] = useState('');
  const [chosen, setChosen] = useState<string[]>([]);
  const [isTried, setTried] = useState(false);
  const [secret, setSecret] = useState<string>();
  const [openId, setOpenId] = useState<string>();
  const { isBusy, failure, run } = useTasks();
  const open = deliveries.find((each) => each.id === openId);
  const isUrl = /^https:\/\/[^\s/]+\.[^\s]+$/.test(url);
  const urlOf = (id: string) => endpoints.find((each) => each.id === id)?.url ?? 'Removed endpoint';

  if (problem) {
    return (
      <div className="part-panel part-hook-note" role="alert">
        {problem.text}
        <Button quiet busy={isBusy('load')} onClick={() => run('load', problem.onRetry)}>
          Try again
        </Button>
      </div>
    );
  }
  if (loading) return <Skeleton shape="rows" count={5} label="Loading webhooks" />;

  return (
    <div className="part-box part-hooks">
      <section aria-label="Endpoints">
        <header>
          <h2>Endpoints</h2>
          <Dialog
            open={isAdding}
            onOpenChange={(next) => {
              setAdding(next);
              if (next) {
                setUrl('');
                setChosen([]);
                setTried(false);
              }
            }}
            trigger={<Button icon="add">Add endpoint</Button>}
            title="Add an endpoint"
            line="Each chosen event is sent to this address as it happens."
            action={{
              label: 'Add endpoint',
              onPress: async () => {
                setTried(true);
                if (!isUrl || chosen.length === 0) throw new Failure('Check the fields above.');
                setSecret(await onCreate(url, chosen));
              },
            }}
          >
            <TextField
              label="Address"
              type="url"
              placeholder="https://example.com/hooks"
              value={url}
              onChange={setUrl}
              problem={
                isTried && !isUrl ? 'Type a full address that starts with https://' : undefined
              }
            />
            <fieldset className="part-hook-events">
              <legend>Events</legend>
              {events.map((event) => (
                <Checkbox
                  key={event.id}
                  label={event.id}
                  {...(event.line && { line: event.line })}
                  checked={chosen.includes(event.id)}
                  onChange={(on) =>
                    setChosen(
                      on ? [...chosen, event.id] : chosen.filter((each) => each !== event.id),
                    )
                  }
                />
              ))}
              {isTried && chosen.length === 0 && (
                <span className="part-hook-bad" role="alert">
                  Choose at least one event.
                </span>
              )}
            </fieldset>
          </Dialog>
        </header>
        {secret && (
          <div className="part-hook-secret" role="status">
            <div>
              <strong>Signing secret. Copy it now, it is not shown again.</strong>
              <code>{secret}</code>
            </div>
            <CopyButton text={secret} label="Copy" />
            <Button quiet onClick={() => setSecret(undefined)}>
              I saved it
            </Button>
          </div>
        )}
        {endpoints.length === 0 ? (
          <EmptyState
            icon="link"
            title="No endpoints"
            line="Add one to tell your own systems when something happens."
          />
        ) : (
          <ul className="part-panel">
            {endpoints.map((endpoint) => {
              const failed = deliveries.filter(
                (each) => each.endpoint === endpoint.id && !isFine(each.status),
              ).length;
              return (
                <li key={endpoint.id}>
                  <div>
                    <code>{endpoint.url}</code>
                    <span>
                      {endpoint.events.length === events.length
                        ? 'All events'
                        : endpoint.events.join(', ')}
                    </span>
                  </div>
                  {!endpoint.on ? (
                    <Tag>Off</Tag>
                  ) : failed > 0 ? (
                    <Tag tone="bad">{failed} failed</Tag>
                  ) : (
                    <Tag tone="ok">Working</Tag>
                  )}
                  <Switch
                    hideLabel
                    label={`Send to ${endpoint.url}`}
                    checked={endpoint.on}
                    onChange={(on) => onToggle(endpoint.id, on)}
                  />
                  <ConfirmDialog
                    title="Delete this endpoint?"
                    line={`Nothing more is sent to ${endpoint.url}.`}
                    action="Delete endpoint"
                    danger
                    onConfirm={() => onRemove(endpoint.id)}
                    trigger={<IconButton icon="trash" label={`Delete ${endpoint.url}`} />}
                  />
                </li>
              );
            })}
          </ul>
        )}
      </section>
      <section aria-label="Deliveries">
        <header>
          <h2>Deliveries</h2>
        </header>
        {deliveries.length === 0 ? (
          <EmptyState title="Nothing has been sent yet" />
        ) : (
          <ul className="part-panel">
            {deliveries.map((each) => (
              <li key={each.id} className="part-hook-sent">
                <button type="button" onClick={() => setOpenId(each.id)}>
                  <Tag tone={isFine(each.status) ? 'ok' : 'bad'}>{answer(each.status)}</Tag>
                  <span>
                    <code>{each.event}</code>
                    <span>{urlOf(each.endpoint)}</span>
                  </span>
                  <span>{each.at}</span>
                </button>
                {!isFine(each.status) && (
                  <Button
                    quiet
                    icon="retry"
                    aria-label={`Send ${each.event} of ${each.at} again`}
                    busy={isBusy(each.id)}
                    onClick={() => run(each.id, () => onRetry(each.id))}
                  >
                    Retry
                  </Button>
                )}
                {failure(each.id) && (
                  <span className="part-hook-bad" role="alert">
                    {failure(each.id)}
                  </span>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
      <Drawer
        open={open !== undefined}
        onOpenChange={(next) => !next && setOpenId(undefined)}
        title={open?.event ?? ''}
        {...(open && {
          actions: (
            <Button
              icon="retry"
              busy={isBusy(open.id)}
              onClick={() => run(open.id, () => onRetry(open.id))}
            >
              Send again
            </Button>
          ),
        })}
      >
        {open && (
          <div className="part-box part-hook-one">
            <p>
              <Tag tone={isFine(open.status) ? 'ok' : 'bad'}>{answer(open.status)}</Tag>
              <span>
                {open.at}
                {open.ms !== undefined && `, ${open.ms} ms`}
              </span>
            </p>
            <p className="part-hook-url">
              <Icon name="link" />
              {urlOf(open.endpoint)}
            </p>
            <CodeBlock title="Request" code={open.request} />
            <CodeBlock title="Response" code={open.response} />
          </div>
        )}
      </Drawer>
    </div>
  );
}
