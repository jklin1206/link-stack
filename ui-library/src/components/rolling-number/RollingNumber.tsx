'use client';
import { useEffect, useRef, useState } from 'react';
import { format as write } from '../format/format';
import '../../base/base.css';
import { skipsMotion } from '../../base/keyboard';
import './RollingNumber.css';

export type RollingNumberProps = {
  value: number;
  format?: Intl.NumberFormatOptions;
};

const digits = Array.from({ length: 10 }, (_, digit) => digit);

/** Each digit rolls to its new value. Screen readers get the number as plain text. */
export function RollingNumber({ value, format }: RollingNumberProps) {
  const text = write.number(value, format);
  const [isStill, setStill] = useState(true);
  const before = useRef(text);
  useEffect(() => {
    if (before.current === text) return;
    before.current = text;
    setStill(Boolean(skipsMotion()));
  }, [text]);
  return (
    <span className="part-box part-rolling" data-still={isStill ? '' : undefined}>
      <span className="part-hidden">{text}</span>
      <span aria-hidden="true">
        {[...text].map((letter, at) => {
          const key = text.length - at;
          return /\d/.test(letter) ? (
            <span key={key} className="part-digit">
              <span style={{ transform: `translateY(${Number(letter) * -10}%)` }}>
                {digits.map((digit) => (
                  <span key={digit}>{digit}</span>
                ))}
              </span>
            </span>
          ) : (
            <span key={key}>{letter}</span>
          );
        })}
      </span>
    </span>
  );
}
