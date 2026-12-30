import { dateOf, type Day } from './dates';
import type { Tone } from './Controls';
import { format } from '../components/format/format';

export type TaxRate = { id: string; name: string; /** 0.2 is 20%. */ rate: number };
export type InvoiceLine = {
  id: string;
  name: string;
  /** A second, quiet line, such as the period it covers. */
  note?: string | undefined;
  count: number | null;
  /** Such as "hours". */
  unit?: string | undefined;
  price: number | null;
  /** The id of a tax rate. Leave it out for no tax. */
  tax?: string | undefined;
  problem?: string | undefined;
};
export type Discount = { kind: 'percent' | 'amount'; value: number };
export type Party = {
  name: string;
  /** The address, one line each. */
  lines?: string[] | undefined;
  email?: string | undefined;
  /** Such as "VAT DE 811 907 980". */
  taxId?: string | undefined;
};
export type InvoiceData = {
  number: string;
  seller: Party & {
    /** An `img` or an `svg`. Without it, the first letter in the brand color. */
    logo?: import('react').ReactNode;
    /** The brand color, as a hex color. */
    color?: string | undefined;
  };
  customer: Party;
  issued: Day;
  due: Day;
  lines: InvoiceLine[];
  taxRates?: TaxRate[] | undefined;
  discount?: Discount | undefined;
  currency?: string | undefined;
  /** What is paid so far. */
  paid?: number | undefined;
  /** Given back as credit. It lowers what is owed. */
  credited?: number | undefined;
  notes?: string | undefined;
  /** How to pay, such as bank details. */
  terms?: string | undefined;
  /** The customer's own number, such as a purchase order. */
  reference?: string | undefined;
};

const cents = (value: number) => Math.round(value * 100 + Math.sign(value) * 1e-7);

export const amountOf = (line: InvoiceLine) => cents((line.count ?? 0) * (line.price ?? 0)) / 100;

/** Counts in cents, so a total never ends a cent off. The discount comes off before tax. */
export function totalsOf({
  lines,
  discount,
  taxRates = [],
  paid = 0,
  credited = 0,
}: Pick<InvoiceData, 'lines' | 'discount' | 'taxRates' | 'paid' | 'credited'>) {
  const sum = lines.reduce((all, line) => all + cents(amountOf(line)), 0);
  const asked = !discount
    ? 0
    : discount.kind === 'percent'
      ? Math.round((sum * discount.value) / 100)
      : cents(discount.value);
  const off = Math.min(Math.max(asked, 0), Math.max(sum, 0));
  const taxes = taxRates.flatMap((rate) => {
    const own = lines.filter((line) => line.tax === rate.id);
    if (own.length === 0) return [];
    const before = own.reduce((all, line) => all + cents(amountOf(line)), 0);
    const base = sum === 0 ? 0 : before - Math.round((off * before) / sum);
    return [{ ...rate, base: base / 100, amount: Math.round(base * rate.rate) / 100 }];
  });
  const total = sum - off + taxes.reduce((all, tax) => all + cents(tax.amount), 0);
  return {
    subtotal: sum / 100,
    discount: off / 100,
    taxes,
    total: total / 100,
    paid,
    credited,
    owed: Math.max(0, total - cents(paid) - cents(credited)) / 100,
  };
}

export const daysBetween = (from: Day, to: Day) =>
  Math.round((dateOf(to).getTime() - dateOf(from).getTime()) / 86_400_000);

/** The state of a sent invoice on a day, in words and a tone. */
export function stateOf(invoice: InvoiceData, today: Day): { text: string; tone: Tone } {
  const { owed, paid, total } = totalsOf(invoice);
  if (owed === 0 && total > 0) return { text: 'Paid', tone: 'ok' };
  const late = daysBetween(invoice.due, today);
  if (late > 0)
    return { text: format.plural(late, { one: '# day late', other: '# days late' }), tone: 'bad' };
  if (paid > 0) return { text: 'Partly paid', tone: 'you' };
  if (late === 0) return { text: 'Due today', tone: 'you' };
  return { text: 'Open', tone: 'busy' };
}
