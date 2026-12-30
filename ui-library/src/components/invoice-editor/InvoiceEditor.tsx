'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { AppFrameProps } from '../app-frame/AppFrame';
import { Combobox } from '../combobox/Combobox';
import { Button, Icon } from '../../base/Controls';
import { DateField } from '../date-field/DateField';
import { addDays } from '../../base/dates';
import { FormProblems } from '../form-problems/FormProblems';
import { IconButton } from '../icon-button/IconButton';
import { totalsOf, type InvoiceData, type Party } from '../../base/invoice';
import { InvoiceDocument } from '../invoice-document/InvoiceDocument';
import { LineItems, type LineItemsProps } from '../line-items/LineItems';
import { Notice } from '../notice/Notice';
import { NumberField } from '../number-field/NumberField';
import { ScreenFrame } from '../../base/ScreenFrame';
import { SegmentedControl } from '../segmented-control/SegmentedControl';
import { TextArea } from '../text-area/TextArea';
import { TextField } from '../text-field/TextField';
import { TopBar } from '../top-bar/TopBar';
import { useTasks } from '../../base/useTasks';
import './InvoiceEditor.css';

export type InvoiceEditorProps = {
  menu?: AppFrameProps['menu'] | undefined;
  /** "New invoice" for a draft without a number. */
  title?: string | undefined;
  /** The draft. The app keeps it. */
  value: InvoiceData;
  onChange: (value: InvoiceData) => void;
  customers: (Party & { id: string })[];
  /** Things sold often. */
  saved?: LineItemsProps['saved'];
  /** Saves the draft, a moment after the last change. Without it, nothing is said about saving. */
  onSave?: ((value: InvoiceData) => void | Promise<void>) | undefined;
  /** Sends it to the customer. Throw a `Failure` to say why it did not go. */
  onSend: (value: InvoiceData) => void | Promise<void>;
  onBack?: (() => void) | undefined;
};

const saveAfterMs = 800;

export function InvoiceEditor({
  menu,
  title,
  value,
  onChange,
  customers,
  saved,
  onSave,
  onSend,
  onBack,
}: InvoiceEditorProps) {
  const [view, setView] = useState('edit');
  const [tries, setTries] = useState(0);
  const [isSent, setSent] = useState(false);
  const [saving, setSaving] = useState<'waits' | 'saving' | 'saved' | 'failed'>();
  const { isBusy, failure, run } = useTasks({ forgets: true });
  const set = (change: Partial<InvoiceData>) => {
    setSent(false);
    onChange({ ...value, ...change });
  };

  const latest = useRef({ value, onSave });
  useEffect(() => {
    latest.current = { value, onSave };
  });
  const first = useRef(JSON.stringify(value, skipLogo));
  const text = JSON.stringify(value, skipLogo);
  const save = useCallback(async () => {
    setSaving('saving');
    try {
      await latest.current.onSave?.(latest.current.value);
      setSaving('saved');
    } catch {
      setSaving('failed');
    }
  }, []);
  useEffect(() => {
    if (!latest.current.onSave || text === first.current) return;
    first.current = text;
    setSaving('waits');
    const timer = setTimeout(save, saveAfterMs);
    return () => clearTimeout(timer);
  }, [text, save]);

  const problems = [
    ...(value.customer.name ? [] : [{ name: 'customer', text: 'Choose a customer.' }]),
    ...(value.number.trim() ? [] : [{ name: 'number', text: 'Give the invoice a number.' }]),
    ...(value.due < value.issued
      ? [{ name: 'due', text: 'The due date is before the invoice date.' }]
      : []),
    ...(value.lines.length ? [] : [{ name: 'lines', text: 'Add at least one line.' }]),
    ...value.lines.flatMap((line, at) =>
      !line.name.trim()
        ? [{ name: `line-${line.id}`, text: `Say what line ${at + 1} is.` }]
        : line.price === null || !line.count
          ? [{ name: `line-${line.id}`, text: `Give line ${at + 1} a quantity and a price.` }]
          : [],
    ),
  ];
  const problemOf = (name: string) =>
    tries ? problems.find((problem) => problem.name === name)?.text : undefined;
  const totals = totalsOf(value);
  const currency = value.currency ?? 'USD';
  const discount = value.discount ?? { kind: 'percent' as const, value: 0 };

  const send = () => {
    setTries(tries + 1);
    if (problems.length) return setView('edit');
    void run(
      'send',
      () => onSend(value),
      () => {
        setSent(true);
        setTries(0);
      },
    );
  };

  return (
    <ScreenFrame menu={menu}>
      <form
        className="part-editor"
        noValidate
        data-view={view}
        onSubmit={(event) => {
          event.preventDefault();
          send();
        }}
      >
        <TopBar
          title={title ?? (value.number ? `Invoice ${value.number}` : 'New invoice')}
          start={onBack && <IconButton icon="left" label="Back" onClick={onBack} />}
          lead={
            saving && (
              <span className="part-editor-saved" role="status" data-state={saving}>
                {saving === 'saved' && <Icon name="check" />}
                {saving === 'failed' ? (
                  <>
                    Draft not saved.{' '}
                    <button type="button" onClick={save}>
                      Try again
                    </button>
                  </>
                ) : saving === 'saved' ? (
                  'Draft saved'
                ) : (
                  'Saving draft'
                )}
              </span>
            )
          }
        >
          <Button type="submit" icon="send" busy={isBusy('send')}>
            Send invoice
          </Button>
        </TopBar>
        <div className="part-editor-switch">
          <SegmentedControl
            label="View"
            value={view}
            onChange={setView}
            options={[
              { value: 'edit', label: 'Edit' },
              { value: 'preview', label: 'Preview' },
            ]}
          />
        </div>
        {isSent && (
          <Notice
            tone="ok"
            title={`Sent to ${value.customer.email ?? value.customer.name}.`}
            onDismiss={() => setSent(false)}
          />
        )}
        {failure('send') && (
          <Notice tone="bad" title="The invoice was not sent.">
            {failure('send')}
          </Notice>
        )}
        <div className="part-editor-grid">
          <div className="part-editor-form" inert={isBusy('send')}>
            <FormProblems problems={tries ? problems : []} tries={tries} />
            <section aria-label="Details" className="part-editor-fields">
              <div className="part-editor-wide">
                <Combobox
                  label="Customer"
                  name="customer"
                  placeholder="Search customers"
                  problem={problemOf('customer')}
                  value={customers.find((each) => each.name === value.customer.name)?.id}
                  options={customers.map((each) => ({
                    value: each.id,
                    label: each.name,
                    ...(each.email && { line: each.email }),
                  }))}
                  onChange={(id) => {
                    const found = customers.find((each) => each.id === id);
                    if (!found) return set({ customer: { name: '' } });
                    const { id: _, ...party } = found;
                    set({ customer: party });
                  }}
                />
              </div>
              <TextField
                label="Invoice number"
                name="number"
                value={value.number}
                onChange={(number) => set({ number })}
                problem={problemOf('number')}
              />
              <TextField
                label="Reference"
                optional
                placeholder="Their order number"
                value={value.reference ?? ''}
                onChange={(reference) => set({ reference })}
              />
              <DateField
                label="Invoice date"
                value={value.issued}
                onChange={(issued) => set({ issued })}
              />
              <DateField
                label="Due date"
                value={value.due}
                onChange={(due) => set({ due })}
                problem={problemOf('due')}
                shortcuts={[7, 14, 30].map((days) => ({
                  label: `${days} days`,
                  value: addDays(value.issued, days),
                }))}
              />
            </section>
            <section aria-label="Items">
              <h2>Items</h2>
              <LineItems
                items={value.lines.map((line) => ({
                  ...line,
                  problem: problemOf(`line-${line.id}`),
                }))}
                onChange={(lines) =>
                  set({ lines: lines.map((line) => ({ ...line, problem: undefined })) })
                }
                onNew={() => ({
                  id: `l${Date.now().toString(36)}${value.lines.length}`,
                  name: '',
                  count: 1,
                  price: null,
                  tax: value.taxRates?.[0]?.id,
                })}
                currency={currency}
                reorder
                {...(value.taxRates && { taxRates: value.taxRates })}
                {...(saved && { saved })}
                sums={[
                  ...(totals.discount ? [{ name: 'Discount', amount: -totals.discount }] : []),
                  ...totals.taxes.map((tax) => ({
                    name: `${tax.name} ${Math.round(tax.rate * 1000) / 10}%`,
                    amount: tax.amount,
                  })),
                  { name: 'Total', amount: totals.total },
                ]}
              />
            </section>
            <section aria-label="Discount and notes" className="part-editor-fields">
              <NumberField
                label="Discount"
                optional
                min={0}
                {...(discount.kind === 'percent'
                  ? { max: 100 }
                  : { format: { style: 'currency', currency } })}
                value={discount.value || null}
                onChange={(next) => set({ discount: { ...discount, value: next ?? 0 } })}
              />
              <div className="part-editor-kind">
                <SegmentedControl
                  label="Discount in"
                  value={discount.kind}
                  onChange={(kind) => set({ discount: { kind: kind as 'percent', value: 0 } })}
                  options={[
                    { value: 'percent', label: 'Percent' },
                    { value: 'amount', label: 'Amount' },
                  ]}
                />
              </div>
              <div className="part-editor-wide">
                <TextArea
                  label="Note to the customer"
                  optional
                  rows={2}
                  value={value.notes ?? ''}
                  onChange={(notes) => set({ notes })}
                />
              </div>
            </section>
          </div>
          <div className="part-editor-preview" role="region" aria-label="Preview">
            <InvoiceDocument invoice={value} />
          </div>
        </div>
      </form>
    </ScreenFrame>
  );
}

/** A logo is an element, and elements cannot be written as text. */
function skipLogo(key: string, each: unknown) {
  return key === 'logo' ? undefined : each;
}
