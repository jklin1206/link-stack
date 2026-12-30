'use client';
import { useId, useLayoutEffect, useRef } from 'react';
import { Icon } from '../../base/Controls';
import '../../base/keyboard';
import '../../base/base.css';
import './CardField.css';

export type Card = { number: string; expiry: string; code: string };
export type CardProblems = Partial<Card>;
export type CardFieldProps = {
  label?: string;
  value: Card;
  onChange: (value: Card) => void;
  /** What is wrong, at the field it is about. `checkCard` finds it. */
  problems?: CardProblems | undefined;
  disabled?: boolean | undefined;
};

export const emptyCard: Card = { number: '', expiry: '', code: '' };

const brands = [
  { name: 'Visa', starts: /^4/, lengths: [16, 13, 19], groups: [4, 4, 4, 4, 3], code: 3 },
  {
    name: 'Mastercard',
    starts: /^(5[1-5]|2[2-7])/,
    lengths: [16],
    groups: [4, 4, 4, 4],
    code: 3,
  },
  { name: 'Amex', starts: /^3[47]/, lengths: [15], groups: [4, 6, 5], code: 4 },
  { name: 'Discover', starts: /^6(011|5)/, lengths: [16], groups: [4, 4, 4, 4], code: 3 },
];
const unknown = { name: '', lengths: [16, 15, 14, 13, 19], groups: [4, 4, 4, 4, 3], code: 3 };
export const cardBrand = (number: string) =>
  brands.find((brand) => brand.starts.test(number.replace(/\D/g, ''))) ?? unknown;

const digits = (text: string) => text.replace(/\D/g, '');
const grouped = (number: string) => {
  let rest = number;
  const groups = cardBrand(number).groups.map((size) => {
    const part = rest.slice(0, size);
    rest = rest.slice(size);
    return part;
  });
  return groups.filter(Boolean).join(' ');
};
const passesSum = (number: string) =>
  [...number].reverse().reduce((sum, digit, at) => {
    const value = Number(digit) * (at % 2 ? 2 : 1);
    return sum + (value > 9 ? value - 9 : value);
  }, 0) %
    10 ===
  0;

/** What is wrong with a card, by field. An empty object means it can be sent. */
export function checkCard({ number, expiry, code }: Card, now = new Date()): CardProblems {
  const problems: CardProblems = {};
  const all = digits(number);
  const brand = cardBrand(all);
  if (!all) problems.number = 'Type the card number.';
  else if (!brand.lengths.includes(all.length))
    problems.number = 'The card number is not complete.';
  else if (!passesSum(all)) problems.number = 'Check the card number. One digit is wrong.';
  const [month, year] = [Number(digits(expiry).slice(0, 2)), Number(digits(expiry).slice(2))];
  if (digits(expiry).length < 4) problems.expiry = 'Type the expiry date as MM / YY.';
  else if (month < 1 || month > 12) problems.expiry = 'There is no such month.';
  else if (new Date(2000 + year, month, 1) <= now) problems.expiry = 'This card has expired.';
  if (digits(code).length !== brand.code)
    problems.code = `The security code has ${brand.code} digits.`;
  return problems;
}

/** Number, expiry and code in one row. */
export function CardField({ label = 'Card', value, onChange, problems, disabled }: CardFieldProps) {
  const id = useId();
  const number = useRef<HTMLInputElement>(null);
  const expiry = useRef<HTMLInputElement>(null);
  const code = useRef<HTMLInputElement>(null);
  const caret = useRef<number>(undefined);
  const brand = cardBrand(value.number);
  const shown = grouped(digits(value.number));
  // The spaces move, so the caret is found again by the digits before it.
  useLayoutEffect(() => {
    if (caret.current === undefined) return;
    let [place, seen] = [0, 0];
    while (place < shown.length && seen < caret.current) if (/\d/.test(shown[place++]!)) seen++;
    number.current?.setSelectionRange(place, place);
    caret.current = undefined;
  });
  const first = problems?.number ?? problems?.expiry ?? problems?.code;
  const fieldProps = (name: keyof Card) => ({
    'aria-invalid': problems?.[name] ? true : undefined,
    'aria-describedby': problems?.[name] ? id : undefined,
    'data-bad': problems?.[name] ? '' : undefined,
    disabled,
    inputMode: 'numeric' as const,
  });
  return (
    <fieldset className="part-box part-field part-card-field" data-invalid={first ? '' : undefined}>
      <legend className="part-label">{label}</legend>
      <div className="part-input">
        <Icon name="card" />
        <input
          ref={number}
          className="part-number-in"
          name="cc-number"
          autoComplete="cc-number"
          aria-label="Card number"
          placeholder="1234 1234 1234 1234"
          value={shown}
          {...fieldProps('number')}
          onChange={(event) => {
            const { value: typed, selectionStart } = event.target;
            const next = digits(typed).slice(0, Math.max(...cardBrand(digits(typed)).lengths));
            caret.current = digits(typed.slice(0, selectionStart ?? typed.length)).length;
            onChange({ ...value, number: next });
            const full = cardBrand(next).lengths[0] === next.length;
            if (full && passesSum(next) && selectionStart === typed.length) expiry.current?.focus();
          }}
        />
        <span className="part-brand-name" aria-live="polite">
          {brand.name}
        </span>
        <input
          ref={expiry}
          className="part-expiry-in"
          name="cc-exp"
          autoComplete="cc-exp"
          aria-label="Expiry date, month and year"
          placeholder="MM / YY"
          value={value.expiry}
          {...fieldProps('expiry')}
          onChange={(event) => {
            let next = digits(event.target.value);
            // A browser fills in a full year.
            if (next.length === 6) next = next.slice(0, 2) + next.slice(4);
            next = next.slice(0, 4);
            if (next.length === 1 && Number(next) > 1) next = `0${next}`;
            const goesBack = event.target.value.length < value.expiry.length;
            const text =
              next.length > 2 || (next.length === 2 && !goesBack)
                ? `${next.slice(0, 2)} / ${next.slice(2)}`
                : next;
            onChange({ ...value, expiry: text });
            if (next.length === 4) code.current?.focus();
          }}
          onKeyDown={(event) => {
            if (event.key === 'Backspace' && !value.expiry) number.current?.focus();
          }}
        />
        <input
          ref={code}
          className="part-code-in"
          name="cc-csc"
          autoComplete="cc-csc"
          aria-label="Security code"
          placeholder={brand.code === 4 ? '4 digits' : 'CVC'}
          value={value.code}
          {...fieldProps('code')}
          onChange={(event) =>
            onChange({ ...value, code: digits(event.target.value).slice(0, brand.code) })
          }
          onKeyDown={(event) => {
            if (event.key === 'Backspace' && !value.code) expiry.current?.focus();
          }}
        />
      </div>
      {first && (
        <span id={id} className="part-problem" role="alert">
          {first}
        </span>
      )}
    </fieldset>
  );
}
