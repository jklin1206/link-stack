'use client';
import type { Tone } from '../../base/Controls';
import { IconButton } from '../icon-button/IconButton';
import './Banner.css';

export type BannerProps = {
  tone?: Exclude<Tone, 'ok'>;
  /** One sentence about the whole app. */
  children: string;
  action?: { label: string; onPress: () => void };
  onDismiss?: () => void;
};

export function Banner({ tone = 'plain', children, action, onDismiss }: BannerProps) {
  return (
    <div className="part-box part-banner" data-tone={tone} role="status">
      <span>
        {children}{' '}
        {action && (
          <button type="button" onClick={action.onPress}>
            {action.label}
          </button>
        )}
      </span>
      {onDismiss && <IconButton icon="cross" label="Dismiss" onClick={onDismiss} />}
    </div>
  );
}
