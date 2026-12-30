'use client';
import { useId, useRef, useState, type ComponentPropsWithoutRef, type ReactNode } from 'react';
import { Button, Icon, Status, Tag } from '../../base/Controls';
import { useSuggested } from '../../base/Field';
import { format } from '../format/format';
import { useTasks } from '../../base/useTasks';
import './Approval.css';

export type ApprovalChange = {
  /** The field, such as "Delivery date". */
  name: string;
  /** Leave it out when there was nothing before. */
  before?: ReactNode;
  after: ReactNode;
};

export type ApprovalField = {
  id: string;
  label: string;
  /** What the agent proposes. The person can change it before the yes. */
  value: string;
  /** The value now, when the action replaces one. */
  before?: string;
  type?: 'text' | 'number' | 'multiline' | 'email' | 'date';
  required?: boolean;
  /** Returns what is wrong, or nothing. */
  validate?: (value: string) => string | undefined;
  /** A problem the server found, such as "Only 12 are in stock". */
  problem?: string;
};

export type ApprovalProps = {
  /** What happens on yes, such as "Pay Harbor Tooling $1,520". */
  title: string;
  /** The facts that decide it. */
  facts?: { name: string; value: ReactNode }[];
  /** What the yes changes, as rows of before and after. */
  changes?: ApprovalChange[];
  /** Values the person may correct in place. `onApprove` gets them all. */
  fields?: ApprovalField[];
  /** Why the agent wants to do it. */
  reason?: ReactNode;
  /** Who asks, such as "Orders agent". */
  from?: string;
  asked?: Date | string | number;
  /** The verb, such as "Pay". */
  approveLabel: string;
  /** The yes destroys something, so its button is red. */
  danger?: boolean;
  rejectLabel?: string;
  onApprove: (values?: Record<string, string>) => void | Promise<void>;
  onReject: (reason?: string) => void | Promise<void>;
  /** A press on reject first asks why. The agent can read the answer. */
  askReason?: boolean;
  /** Each change of a field, such as to check it on the server. */
  onEdit?: (values: Record<string, string>) => void;
  /** Why it cannot be approved now. Reject still works. */
  blocked?: string | undefined;
  /** Set after the answer. */
  answer?: 'approved' | 'rejected' | undefined;
  /** Shown after the answer, such as "Paid at 9:41". */
  outcome?: string;
  /** Who answered, and when. */
  by?: string;
  at?: Date | string | number | undefined;
  /** Takes the answer back. Leave it out when it cannot be done. */
  onUndo?: (() => void | Promise<void>) | undefined;
  /** `false` shows the title and the buttons only, for a long list. */
  defaultOpen?: boolean;
};

const when = (at: Date | string | number) => {
  const day = format.date(at);
  return day === format.date(Date.now()) ? format.time(at) : `${day}, ${format.time(at)}`;
};

/** A field holds what the agent suggests, so the first key replaces it. A long text stays as it is. */
function Proposal({
  box: Box,
  ...props
}: { box: 'input' | 'textarea' } & ComponentPropsWithoutRef<'input'> &
  ComponentPropsWithoutRef<'textarea'>) {
  const chooses = useSuggested(Box === 'input');
  return <Box {...props} {...(Box === 'input' && (chooses as object))} />;
}

export function Approval({
  title,
  facts = [],
  changes = [],
  fields = [],
  reason,
  from,
  asked,
  approveLabel,
  danger,
  rejectLabel = 'Reject',
  onApprove,
  onReject,
  askReason,
  onEdit,
  blocked,
  answer,
  outcome,
  by,
  at,
  onUndo,
  defaultOpen = true,
}: ApprovalProps) {
  const { isBusy, failure, run } = useTasks({ forgets: true });
  const [edits, setEdits] = useState<Record<string, string>>({});
  const [left, setLeft] = useState<Record<string, boolean>>({});
  const [why, setWhy] = useState<string>();
  const [shown, setShown] = useState<boolean>();
  const card = useRef<HTMLDivElement>(null);
  const id = useId();
  const hasBody = !!(reason || facts.length || changes.length || fields.length);
  const foldsAway = !defaultOpen || (!!answer && !!(changes.length || fields.length || reason));
  const isOpen = !foldsAway || (shown ?? false);

  const valueOf = (field: ApprovalField) => edits[field.id] ?? field.value;
  const values = () => Object.fromEntries(fields.map((field) => [field.id, valueOf(field)]));
  const ownProblem = (field: ApprovalField) =>
    field.required && !valueOf(field).trim()
      ? `${field.label} is missing.`
      : field.validate?.(valueOf(field));

  const approve = () => {
    const wrong = fields.find(ownProblem);
    if (wrong) {
      setLeft(Object.fromEntries(fields.map((field) => [field.id, true])));
      setShown(true);
      requestAnimationFrame(() =>
        card.current?.querySelector<HTMLElement>(`[data-field="${CSS.escape(wrong.id)}"]`)?.focus(),
      );
      return;
    }
    void run('approve', () => (fields.length ? onApprove(values()) : onApprove()));
  };
  const reject = () => {
    if (askReason && why === undefined) return setWhy('');
    void run('reject', () => (askReason ? onReject(why?.trim() || undefined) : onReject()));
  };

  const head = (
    <>
      <strong>{title}</strong>
      {(from || asked !== undefined) && (
        <span className="part-from">
          {[from, asked !== undefined && when(asked)].filter(Boolean).join(' · ')}
        </span>
      )}
    </>
  );

  return (
    <div ref={card} className="part-panel part-approval" data-answer={answer}>
      <div className="part-top">
        {foldsAway && hasBody ? (
          <button type="button" aria-expanded={isOpen} onClick={() => setShown(!isOpen)}>
            <span>{head}</span>
            <Icon name="right" />
          </button>
        ) : (
          <span>{head}</span>
        )}
      </div>
      {isOpen && hasBody && (
        <div className="part-body">
          {reason && <p className="part-reason">{reason}</p>}
          {!!(facts.length || changes.length) && (
            <dl>
              {changes.map((change) => (
                <div key={change.name}>
                  <dt>{change.name}</dt>
                  <dd>
                    {change.before !== undefined && <del>{change.before}</del>}
                    {/* The arrow stays with the new value when the two need two lines. */}
                    <span className="part-new">
                      {change.before !== undefined && (
                        <>
                          <Icon name="arrowRight" />
                          <span className="part-hidden">becomes</span>
                        </>
                      )}
                      <ins>{change.after}</ins>
                    </span>
                  </dd>
                </div>
              ))}
              {facts.map((fact) => (
                <div key={fact.name}>
                  <dt>{fact.name}</dt>
                  <dd>{fact.value}</dd>
                </div>
              ))}
            </dl>
          )}
          {fields.length > 0 && (
            <div className="part-values">
              {fields.map((field) => {
                const value = valueOf(field);
                const problem = field.problem ?? (left[field.id] ? ownProblem(field) : undefined);
                const Box = field.type === 'multiline' ? 'textarea' : 'input';
                return (
                  <div key={field.id} data-wide={field.type === 'multiline' ? '' : undefined}>
                    <label htmlFor={`${id}${field.id}`}>{field.label}</label>
                    {answer ? (
                      <output id={`${id}${field.id}`}>{value || '—'}</output>
                    ) : (
                      <Proposal
                        box={Box}
                        id={`${id}${field.id}`}
                        data-field={field.id}
                        {...(Box === 'input' && {
                          type: field.type === 'number' ? 'text' : (field.type ?? 'text'),
                          inputMode: field.type === 'number' ? ('decimal' as const) : undefined,
                        })}
                        {...(Box === 'textarea' && { rows: 3 })}
                        value={value}
                        aria-invalid={problem ? true : undefined}
                        aria-describedby={`${id}${field.id}note`}
                        onChange={(event) => {
                          const next = { ...values(), [field.id]: event.target.value };
                          setEdits((old) => ({ ...old, [field.id]: event.target.value }));
                          onEdit?.(next);
                        }}
                        onBlur={() => setLeft((old) => ({ ...old, [field.id]: true }))}
                      />
                    )}
                    <span className="part-note" id={`${id}${field.id}note`}>
                      {problem ? (
                        <span className="part-problem" role="alert">
                          {problem}
                        </span>
                      ) : value !== field.value ? (
                        <>
                          Proposed: {field.value || '—'}
                          {!answer && (
                            <button
                              type="button"
                              onClick={() => {
                                setEdits((old) => ({ ...old, [field.id]: field.value }));
                                onEdit?.({ ...values(), [field.id]: field.value });
                              }}
                            >
                              Put back
                            </button>
                          )}
                        </>
                      ) : (
                        field.before !== undefined && `Now: ${field.before || '—'}`
                      )}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
      {why !== undefined && !answer && (
        <div className="part-why">
          <label htmlFor={`${id}why`}>Why not? The agent reads this.</label>
          <textarea
            id={`${id}why`}
            // oxlint-disable-next-line jsx-a11y/no-autofocus -- The person has just pressed Reject.
            autoFocus
            rows={2}
            value={why}
            onChange={(event) => setWhy(event.target.value)}
            onKeyDown={(event) => {
              if (event.key !== 'Escape') return;
              event.stopPropagation();
              setWhy(undefined);
            }}
          />
        </div>
      )}
      <div className="part-end">
        <Status problem={failure('approve') ?? failure('reject') ?? failure('undo')}>
          {answer ? (
            <span className="part-said">
              <Tag tone={answer === 'approved' ? 'ok' : 'plain'}>
                {answer === 'approved' ? 'Approved' : 'Rejected'}
              </Tag>
              <span>
                {[outcome, by && `By ${by}`, at !== undefined && when(at)]
                  .filter(Boolean)
                  .join(' · ')}
              </span>
            </span>
          ) : (
            blocked
          )}
        </Status>
        {answer ? (
          onUndo && (
            <Button
              once
              quiet
              icon="undo"
              busy={isBusy('undo')}
              onClick={() => run('undo', onUndo)}
            >
              Undo
            </Button>
          )
        ) : (
          <>
            {why !== undefined && (
              <Button quiet disabled={isBusy('reject')} onClick={() => setWhy(undefined)}>
                Cancel
              </Button>
            )}
            <Button
              once
              quiet
              disabled={isBusy('approve')}
              busy={isBusy('reject')}
              onClick={reject}
            >
              {rejectLabel}
            </Button>
            {why === undefined && (
              <Button
                once
                danger={danger}
                disabled={isBusy('reject') || !!blocked}
                busy={isBusy('approve')}
                onClick={approve}
              >
                {approveLabel}
              </Button>
            )}
          </>
        )}
      </div>
    </div>
  );
}
