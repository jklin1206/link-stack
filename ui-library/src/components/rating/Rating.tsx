'use client';
import { useState } from 'react';
import { Icon } from '../../base/Controls';
import { format } from '../format/format';
import '../../base/base.css';
import '../../base/keyboard';
import './Rating.css';

export type RatingProps = {
  /** From 0 to 5. A part of a star shows when it is read. */
  value: number;
  /** With it, the person chooses 1 to 5 stars. */
  onChange?: (value: number) => void;
  /** What is rated, for screen readers. */
  label?: string;
  /** How many ratings the value comes from. */
  count?: number;
  size?: 'normal' | 'large';
  /** Shows the number beside the stars. */
  showValue?: boolean;
};

const stars = [1, 2, 3, 4, 5];
const names = ['Very bad', 'Bad', 'Fair', 'Good', 'Excellent'];

export function Rating({
  value,
  onChange,
  label = 'Rating',
  count,
  size = 'normal',
  showValue = true,
}: RatingProps) {
  const [over, setOver] = useState<number>();
  if (!onChange) {
    const said = value.toFixed(1);
    return (
      <span
        className="part-box part-rating"
        data-size={size}
        role="img"
        aria-label={`${label}: ${said} of 5${count === undefined ? '' : `, from ${format.count(count)}`}`}
      >
        <span className="part-stars" aria-hidden="true">
          {stars.map((star) => (
            <span key={star}>
              <Icon name="star" />
              <span style={{ width: `${Math.min(1, Math.max(0, value - star + 1)) * 100}%` }}>
                <Icon name="star" />
              </span>
            </span>
          ))}
        </span>
        {showValue && <strong aria-hidden="true">{said}</strong>}
        {count !== undefined && <span aria-hidden="true">({format.count(count)})</span>}
      </span>
    );
  }
  const shown = over ?? value;
  return (
    <div className="part-box part-rating" data-size={size}>
      <div
        className="part-stars"
        role="radiogroup"
        aria-label={label}
        onPointerLeave={() => setOver(undefined)}
      >
        {stars.map((star) => (
          <label
            key={star}
            data-on={star <= shown ? '' : undefined}
            onPointerEnter={() => setOver(star)}
          >
            <input
              type="radio"
              name={label}
              aria-label={`${star} of 5, ${names[star - 1]}`}
              checked={value === star}
              onChange={() => onChange(star)}
            />
            <Icon name="star" />
          </label>
        ))}
      </div>
      {showValue && <span aria-hidden="true">{shown ? names[Math.round(shown) - 1] : ''}</span>}
    </div>
  );
}
