'use client';
import { Icon } from '../../base/Controls';
import type { IconName } from '../../base/icons';
import '../../base/keyboard';
import './SourceList.css';

export type SourceListProps = {
  title?: string;
  sources: {
    id: string;
    name: string;
    icon?: IconName;
    /** The lines the agent used, word for word. */
    passages: string[];
    onOpen?: () => void;
  }[];
};

export function SourceList({ title = 'Used for this answer', sources }: SourceListProps) {
  return (
    <div className="part-panel part-sources">
      <div className="part-top">
        <strong>{title}</strong>
      </div>
      <ul>
        {sources.map((source) => (
          <li key={source.id}>
            <Icon name={source.icon ?? 'file'} />
            {source.onOpen ? (
              <button type="button" onClick={source.onOpen}>
                {source.name}
              </button>
            ) : (
              <span>{source.name}</span>
            )}
            {source.passages.map((passage) => (
              <q key={passage}>{passage}</q>
            ))}
          </li>
        ))}
      </ul>
    </div>
  );
}
