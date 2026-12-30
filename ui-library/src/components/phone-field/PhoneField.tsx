'use client';
import { Combobox } from '@base-ui/react/combobox';
import { Field as Base } from '@base-ui/react/field';
import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Icon } from '../../base/Controls';
import { Field, type FieldProps } from '../../base/Field';
import { countryOf, phoneCountries, type PhoneCountry } from './phoneCountries';
import { usePortal } from '../../base/portal';
import '../select/Select.css';
import './PhoneField.css';

export type PhoneFieldProps = FieldProps & {
  /** The whole number, such as "+15551234567", or "" while there is none. */
  value: string;
  onChange: (value: string) => void;
  /** Where most of the people are, as two letters such as "GB". */
  country?: string;
};

/** True when the country code exists and the length can be right. It does not prove that somebody answers. */
export function isPhone(value: string) {
  if (!/^\+\d+$/.test(value)) return false;
  const digits = value.slice(1);
  const dial = countryOf(digits)?.dial;
  return phoneCountries.some(
    (each) => each.dial === dial && each.lengths.includes(digits.length - each.dial.length),
  );
}

/** What people call a country, besides its name and its two letters. */
const otherNames: Record<string, string> = { GB: 'UK', US: 'USA', AE: 'UAE' };
const most = 15;
const isFromAbroad = (text: string) => /^\s*(\+|00)/.test(text);
const digitsOf = (text: string) => text.replace(/\D/g, '');

/** "(212) 555-0123" in North America, and groups of three elsewhere. */
function spaced({ dial }: PhoneCountry, local: string) {
  if (dial !== '1') return local.replace(/(\d{3})(?=\d{2})/g, '$1 ').trim();
  if (local.length <= 3) return local;
  const [area, start, end] = [local.slice(0, 3), local.slice(3, 6), local.slice(6)];
  return `(${area}) ${start}${end && `-${end}`}`;
}

/** Without the zero that people write only inside the country: "030" and "+49 (0)30" are both "30". */
function withoutTrunk({ trunk, lengths }: PhoneCountry, local: string) {
  // No number starts with this zero, but one can start with an 8 that is also a prefix.
  const isTooLong = local.length > Math.min(...lengths) && !lengths.includes(local.length);
  const isPrefix = trunk === '0' ? local.length > 1 : isTooLong;
  return trunk && local.startsWith(trunk) && isPrefix ? local.slice(trunk.length) : local;
}

export function PhoneField({
  value,
  onChange,
  country: start = 'US',
  name,
  ...field
}: PhoneFieldProps) {
  const portal = usePortal();
  const input = useRef<HTMLInputElement>(null);
  const caret = useRef<number>(undefined);
  const [chosen, setChosen] = useState(
    () => phoneCountries.find(({ code }) => code === start) ?? phoneCountries[0]!,
  );
  /** A number from abroad that has no country yet shows as it was typed. */
  const [raw, setRaw] = useState<{ text: string; value: string }>();
  const countries = useMemo(() => {
    const names = new Intl.DisplayNames(['en'], { type: 'region' });
    return phoneCountries
      .map((each) => ({ ...each, name: names.of(each.code) ?? each.code }))
      .sort((a, b) => a.name.localeCompare(b.name));
  }, []);
  type Named = (typeof countries)[number];
  const [query, setQuery] = useState('');
  const found = useMemo(() => {
    const words = query.trim().toLowerCase();
    if (!words) return countries;
    /** What starts with the words comes before what only has them. */
    const placeOf = ({ name: full, code, dial }: Named) => {
      if ([code, otherNames[code]].some((short) => short?.toLowerCase() === words)) return 0;
      const place = full.toLowerCase().indexOf(words);
      if (place === 0 || `+${dial}`.startsWith(words) || dial.startsWith(words)) return 1;
      return place > 0 ? 2 : 3;
    };
    return [0, 1, 2].flatMap((place) => countries.filter((each) => placeOf(each) === place));
  }, [countries, query]);

  const digits = digitsOf(value);
  const isWhole = value.startsWith('+');
  const own = isWhole ? countryOf(digits, chosen) : undefined;
  const country = own ?? chosen;
  const named = countries.find(({ code }) => code === country.code)!;
  const local = own ? digits.slice(own.dial.length) : digits;
  const shown = raw?.value === value ? raw.text : isWhole && !own ? value : spaced(country, local);

  useLayoutEffect(() => {
    const box = input.current;
    const count = caret.current;
    caret.current = undefined;
    if (count === undefined || !box || document.activeElement !== box) return;
    let at = 0;
    for (let seen = 0; at < shown.length && seen < count; at += 1) {
      if (/\d/.test(shown[at]!)) seen += 1;
    }
    box.setSelectionRange(at, at);
  });

  const put = (next: string, text?: string) => {
    setRaw(text === undefined ? undefined : { text, value: next });
    if (next !== value) onChange(next);
  };

  const takeWhole = (text: string) => {
    const all = digitsOf(text.replace(/^\s*00/, '+')).slice(0, most + 1);
    const from = countryOf(all, chosen);
    if (from) setChosen(from);
    if (from && all.length > from.dial.length) {
      const rest = withoutTrunk(from, all.slice(from.dial.length));
      return put(`+${from.dial}${rest}`.slice(0, most + 1));
    }
    return put(from || !all ? '' : `+${all.slice(0, most)}`, text);
  };
  const type = (box: HTMLInputElement, kind = '') => {
    const text = box.value;
    if (isFromAbroad(text)) return takeWhole(text);
    let next = digitsOf(text);
    let before = digitsOf(text.slice(0, box.selectionStart ?? text.length)).length;
    // Only a bracket, a space or a dash went away, so the digit beside it goes too.
    const isMark = kind.startsWith('deleteContent') && next === local && text.length < shown.length;
    if (isMark && kind === 'deleteContentForward') {
      next = next.slice(0, before) + next.slice(before + 1);
    } else if (isMark && before) {
      before -= 1;
      next = next.slice(0, before) + next.slice(before + 1);
    }
    const kept = withoutTrunk(country, next);
    before = Math.max(0, before - (next.length - kept.length));
    caret.current = before;
    put(kept && `+${country.dial}${kept.slice(0, most - country.dial.length)}`);
  };

  return (
    <Field {...field}>
      <div className="part-input part-phone">
        <Base.Root disabled={field.disabled ?? false} className="part-country">
          <Combobox.Root
            items={countries}
            filteredItems={found}
            inputValue={query}
            onInputValueChange={setQuery}
            onOpenChange={() => setQuery('')}
            value={named}
            disabled={field.disabled ?? false}
            autoHighlight
            itemToStringLabel={(each: Named) => `${each.name} ${each.code} +${each.dial}`}
            onValueChange={(next: Named | null) => {
              if (!next) return;
              setChosen(next);
              put(local && `+${next.dial}${local.slice(0, most - next.dial.length)}`);
            }}
          >
            <Combobox.Trigger aria-label={`Country: ${named.name}, +${country.dial}`}>
              <span>{country.code}</span>
              <span>+{country.dial}</span>
              <Icon name="down" />
            </Combobox.Trigger>
            <Combobox.Portal container={portal}>
              <Combobox.Positioner className="part-positioner" sideOffset={8} align="start">
                <Combobox.Popup
                  className="part-box part-popup part-select-popup part-countries"
                  aria-label="Country"
                >
                  <div className="part-find">
                    <Icon name="search" />
                    <Combobox.Input aria-label="Find a country" placeholder="Find a country" />
                  </div>
                  <Combobox.Empty className="part-none">No country has that name.</Combobox.Empty>
                  <Combobox.List>
                    {(each: Named) => (
                      <Combobox.Item key={each.code} value={each} className="part-item">
                        <span>{each.name}</span>
                        <span className="part-last">+{each.dial}</span>
                      </Combobox.Item>
                    )}
                  </Combobox.List>
                </Combobox.Popup>
              </Combobox.Positioner>
            </Combobox.Portal>
          </Combobox.Root>
        </Base.Root>
        <Base.Control
          ref={input}
          type="tel"
          autoComplete="tel"
          value={shown}
          onChange={(event) =>
            type(event.target as HTMLInputElement, (event.nativeEvent as InputEvent).inputType)
          }
          onPaste={(event) => {
            const text = event.clipboardData.getData('text');
            if (!isFromAbroad(text)) return;
            // A whole number takes the place of the old one, wherever the caret stands.
            event.preventDefault();
            takeWhole(text);
          }}
          onBlur={() => !value && setRaw(undefined)}
        />
        {name && (
          <input type="hidden" name={name} value={value} disabled={field.disabled ?? false} />
        )}
      </div>
    </Field>
  );
}
