/* Rules adapted from Batuhan Karasakal's Skills (MIT). See credits.md. */

/** What shows when nobody knows the value. A zero is a value. */
export const missing = '—';

/** Holds a month and its day on one line: a no-break space between them, either way round. */
export const keepDay = (text: string) =>
  text.replace(/(\p{L}\.?) (?=\d{1,2}(?!\d))|(\d\.?) (?=\p{L})/gu, '$1$2\u00a0');

type Amount = number | null | undefined;
type When = Date | string | number;
export type FormatOptions = {
  /** The language and region, such as "de-DE". Give the server and the browser the same one. */
  locale?: string;
  /** Such as "Europe/Berlin". Without it, the zone of the computer. */
  timeZone?: string;
};
export type PluralForms = Partial<Record<Intl.LDMLPluralRule, string>> & {
  other: string;
  /** The words for zero, such as "No orders". */
  none?: string;
};

const kept = new Map<string, unknown>();
/** Making a formatter costs far more than using it, so each one is made once. */
const keep = <Made>(key: string, make: () => Made): Made => {
  if (!kept.has(key)) kept.set(key, make());
  return kept.get(key) as Made;
};
/** At most three digits, and at most one after the point: 1.2K, 48.2K, 123K. */
const short = (value: Amount): Intl.NumberFormatOptions => ({
  notation: 'compact',
  maximumSignificantDigits: value && Math.floor(Math.log10(Math.abs(value))) % 3 === 0 ? 2 : 3,
});
const isKnown = (value: Amount): value is number =>
  value !== null && value !== undefined && Number.isFinite(value);

/** Numbers, money, sizes, times and lists, written the way the reader's region writes them. */
export function formats({ locale = 'en-US', timeZone }: FormatOptions = {}) {
  const number = (value: Amount, options: Intl.NumberFormatOptions = {}) => {
    if (!isKnown(value)) return missing;
    const made = keep(
      `n${locale}${JSON.stringify(options)}`,
      () => new Intl.NumberFormat(locale, options),
    );
    return made
      .formatToParts(value)
      .map((part) => (part.type === 'minusSign' ? part.value.replace('-', '−') : part.value))
      .join('');
  };
  const partsOf = (value: number, options: Intl.NumberFormatOptions) =>
    keep(
      `n${locale}${JSON.stringify(options)}`,
      () => new Intl.NumberFormat(locale, options),
    ).formatToParts(value);
  /** One writer for figures that stand together, so all have the same number of decimals. */
  const alike = (values: Amount[], options: Intl.NumberFormatOptions = {}, isUnit = false) => {
    const loose = { ...options, minimumFractionDigits: 0 };
    let digits = Math.max(
      0,
      ...values
        .filter(isKnown)
        .map(
          (value) =>
            partsOf(value, loose).find(({ type }) => type === 'fraction')?.value.length ?? 0,
        ),
    );
    // Money with any cents shows all of them: $182.40, never $182.4.
    if (digits && options.style === 'currency' && options.notation !== 'compact' && !isUnit) {
      const own = new Intl.NumberFormat(locale, { style: 'currency', currency: options.currency! });
      digits = Math.max(digits, own.resolvedOptions().maximumFractionDigits ?? 2);
    }
    const fixed = { ...options, minimumFractionDigits: digits, maximumFractionDigits: digits };
    return (value: Amount) => number(value, fixed);
  };
  /** The words of an axis: one unit and one number of decimals, such as $0, $5K and $10K. */
  const axis = (ticks: number[], options: Intl.NumberFormatOptions = {}) => {
    const top = Math.max(0, ...ticks.map(Math.abs));
    const plain: Intl.NumberFormatOptions = {
      ...options,
      notation: 'standard',
      minimumFractionDigits: 0,
      maximumFractionDigits: 6,
    };
    if (top < 10_000) return alike(ticks, plain);
    const size = 1000 ** Math.floor(Math.log10(top) / 3);
    const unit = partsOf(size, { notation: 'compact' });
    const suffix = unit
      .slice(unit.map(({ type }) => type).lastIndexOf('integer') + 1)
      .map(({ value }) => value)
      .join('');
    const write = alike(
      ticks.map((tick) => tick / size),
      plain,
      // $2.5M, not $2.50M.
      true,
    );
    return (value: Amount) => {
      if (!isKnown(value) || value === 0)
        return number(value, { ...plain, maximumFractionDigits: 0 });
      // After the last digit, so a currency that stands behind stays behind.
      return write(value / size).replace(/\d(?=\D*$)/, (digit) => digit + suffix);
    };
  };
  const date = (when: When, options: Intl.DateTimeFormatOptions) =>
    keep(
      `d${locale}${timeZone}${JSON.stringify(options)}`,
      () => new Intl.DateTimeFormat(locale, { ...(timeZone && { timeZone }), ...options }),
    ).format(
      // A day without a time is that day everywhere, so it is read at noon.
      new Date(
        typeof when === 'string' && /^\d{4}-\d\d-\d\d$/.test(when) ? `${when}T12:00Z` : when,
      ),
    );
  const unit = (value: number, name: string, options: Intl.NumberFormatOptions = {}) =>
    number(value, { style: 'unit', unit: name, unitDisplay: 'narrow', ...options });

  const count = (value: Amount) => number(value, { maximumFractionDigits: 0 });
  const plural = (value: number, forms: PluralForms) => {
    if (value === 0 && forms.none !== undefined) return forms.none;
    const rule = keep(`p${locale}`, () => new Intl.PluralRules(locale)).select(value);
    return (forms[rule] ?? forms.other).replace('#', count(value));
  };

  return {
    number,
    alike,
    axis,
    /** 12,480 */
    count,
    /** 48.2K, for a tile or an axis. Keep the full number one step away. */
    compact: (value: Amount) => number(value, short(value)),
    /** $1,520.00. The currency belongs to the amount, never to the reader. */
    money: (value: Amount, currency = 'USD', { short: isShort = false } = {}) =>
      number(value, {
        style: 'currency',
        currency,
        ...(isShort && short(value)),
        ...(!isShort && isKnown(value) && Number.isInteger(value) && { minimumFractionDigits: 0 }),
      }),
    /** 0.123 is 12.3%. A little is "<0.1%", and nearly all of it is never 100%. */
    percent: (share: Amount) => {
      if (!isKnown(share)) return missing;
      const options = { style: 'percent', maximumFractionDigits: 1 } as const;
      if (share > 0 && share < 0.001) return `<${number(0.001, options)}`;
      if (share < 1 && share > 0.999) return number(0.999, options);
      return number(share, options);
    },
    /** +8.2%, −3.1% or 0% */
    change: (share: Amount) =>
      number(share, { style: 'percent', maximumFractionDigits: 1, signDisplay: 'exceptZero' }),
    /** 4.4 MB. One thousand bytes are 1 kB, as the computer counts files. */
    bytes: (value: Amount) => {
      if (!isKnown(value)) return missing;
      if (Math.abs(value) < 1000) return unit(value, 'byte', { unitDisplay: 'long' });
      const names = ['kilobyte', 'megabyte', 'gigabyte', 'terabyte', 'petabyte'];
      let at = 0;
      let size = value / 1000;
      while (Math.abs(size) >= 999.5 && at < names.length - 1) {
        size /= 1000;
        at += 1;
      }
      const digits = Math.abs(size) < 99.95 ? 1 : 0;
      return unit(size, names[at]!, { unitDisplay: 'short', maximumFractionDigits: digits });
    },
    /** 380ms, 4.2s, 1m 24s or 2h 3m, from milliseconds */
    duration: (ms: Amount) => {
      if (!isKnown(ms)) return missing;
      if (ms < 999.5) return unit(Math.round(ms), 'millisecond');
      if (ms < 9950) return unit(ms / 1000, 'second', { maximumFractionDigits: 1 });
      const sizes = [
        ['day', 86_400],
        ['hour', 3600],
        ['minute', 60],
        ['second', 1],
      ] as const;
      const raw = ms / 1000;
      const from = sizes.findIndex(([, size]) => raw >= size - size * 0.0005);
      const smallest = sizes[Math.min(from + 1, 3)]![1];
      let left = Math.round(raw / smallest) * smallest;
      return sizes
        .map(([name, size]) => {
          const many = Math.floor(left / size);
          left -= many * size;
          return many ? unit(many, name) : '';
        })
        .filter(Boolean)
        .slice(0, 2)
        .join(' ');
    },
    /** Jan 14, with the year when it is another one. The month is always a word. */
    date: (when: When, now: When = Date.now()) => {
      const year = (of: When) => date(of, { year: 'numeric' });
      return keepDay(
        date(when, {
          month: 'short',
          day: 'numeric',
          ...(year(when) !== year(now) && { year: 'numeric' }),
        }),
      );
    },
    time: (when: When) => date(when, { hour: 'numeric', minute: '2-digit' }),
    /** "1 order", "12 orders" or "No orders". `#` is the number. */
    plural,
    /** "Ana, Ben, and 3 others". It never says "and 1 other". */
    list: (names: string[], { most = 2, others = '# others' } = {}) => {
      const isLong = names.length > most + 1;
      const shown = isLong ? names.slice(0, most) : names;
      const rest = isLong ? [others.replace('#', count(names.length - most))] : [];
      return keep(`l${locale}`, () => new Intl.ListFormat(locale, { type: 'conjunction' })).format([
        ...shown,
        ...rest,
      ]);
    },
  };
}

/** The same, for English (US) and the time zone of the computer. */
export const format = formats();

/** "q4-revenue-by…approved.csv". Files and codes keep their end, because the end tells them apart. */
export function shortenMiddle(text: string, most = 32) {
  const letters = [...text];
  if (letters.length <= most) return text;
  const ending = /\.[a-z0-9]{1,6}$/i.exec(text)?.[0].length ?? 0;
  const tail = Math.min(most - 2, Math.max(ending + 6, Math.floor((most - 1) * 0.4)));
  return `${letters.slice(0, most - 1 - tail).join('')}…${letters.slice(-tail).join('')}`;
}
