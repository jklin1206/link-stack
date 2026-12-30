'use client';
import { Icon, Problem } from '../../base/Controls';
import { IconButton } from '../icon-button/IconButton';
import './FileList.css';

export type FileItem = {
  id: string;
  name: string;
  /** Such as "240 KB" or "3 pages". */
  size: string;
  /** From 0 to 1, while it uploads. */
  progress?: number;
  problem?: string;
};

export type FileListProps = {
  label?: string;
  files: FileItem[];
  onOpen?: (id: string) => void;
  onRemove?: (id: string) => void;
  onRetry?: (id: string) => void;
};

export function FileList({ label = 'Files', files, onOpen, onRemove, onRetry }: FileListProps) {
  return (
    <ul className="part-panel part-files" aria-label={label}>
      {files.map((file) => (
        <li key={file.id}>
          <Icon name={/\.(png|jpe?g|webp)$/i.test(file.name) ? 'eye' : 'file'} />
          {onOpen && file.progress === undefined && !file.problem ? (
            <button type="button" onClick={() => onOpen(file.id)}>
              {file.name}
            </button>
          ) : (
            <span>{file.name}</span>
          )}
          <span className="part-size">
            {file.progress === undefined ? file.size : `${Math.round(file.progress * 100)}%`}
          </span>
          {file.problem && onRetry && (
            <IconButton
              icon="retry"
              label={`Try ${file.name} again`}
              onClick={() => onRetry(file.id)}
            />
          )}
          {onRemove && (
            <IconButton
              icon="cross"
              label={`Remove ${file.name}`}
              onClick={() => onRemove(file.id)}
            />
          )}
          {file.problem && <Problem>{file.problem}</Problem>}
          {file.progress !== undefined && <i style={{ width: `${file.progress * 100}%` }} />}
        </li>
      ))}
    </ul>
  );
}
