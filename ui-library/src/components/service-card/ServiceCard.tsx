'use client';
import { Icon } from '../../base/Controls';
import { format } from '../format/format';
import { Rating } from '../rating/Rating';
import { sayLength } from '../../base/times';
import '../../base/base.css';
import '../../base/keyboard';
import './ServiceCard.css';

export type ServiceCardProps = {
  name: string;
  /** How long it takes. */
  minutes?: number;
  price?: number;
  /** "from $40" in place of "$40". */
  from?: boolean;
  currency?: string;
  /** One or two lines about it. */
  line?: string;
  picture?: string;
  rating?: number;
  reviews?: number;
  chosen?: boolean;
  /** With it, the whole card is a button. */
  onPick?: () => void;
};

export function ServiceCard({
  name,
  minutes,
  price,
  from,
  currency = 'USD',
  line,
  picture,
  rating,
  reviews,
  chosen,
  onPick,
}: ServiceCardProps) {
  const Box = onPick ? 'button' : 'div';
  return (
    <Box
      className="part-box part-service-card"
      data-chosen={chosen ? '' : undefined}
      {...(onPick && { type: 'button' as const, onClick: onPick, 'aria-pressed': Boolean(chosen) })}
    >
      {picture && <img src={picture} alt="" />}
      <span className="part-about">
        <strong>{name}</strong>
        {line && <span className="part-line">{line}</span>}
        <span className="part-facts">
          {minutes !== undefined && <span>{sayLength(minutes)}</span>}
          {rating !== undefined && (
            <Rating value={rating} {...(reviews !== undefined && { count: reviews })} />
          )}
        </span>
      </span>
      {price !== undefined && (
        <strong className="part-price">
          {from && <small>from </small>}
          {format.money(price, currency)}
        </strong>
      )}
      {chosen && <Icon name="check" />}
    </Box>
  );
}
