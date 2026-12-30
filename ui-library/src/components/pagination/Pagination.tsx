'use client';
import { IconButton } from '../icon-button/IconButton';
import { Menu } from '../menu/Menu';
import { format } from '../format/format';
import './Pagination.css';

export type PaginationProps = {
  /** The first page is 1. */
  page: number;
  /** How many rows there are in all. */
  total: number;
  pageSize: number;
  onChange: (page: number) => void;
  /** With `onSize`, people choose how many rows a page has, such as 25, 50 and 100. */
  sizes?: number[];
  /** Start at the first page again. */
  onSize?: (pageSize: number) => void;
};

export function Pagination({
  page: asked,
  total,
  pageSize,
  onChange,
  sizes,
  onSize,
}: PaginationProps) {
  const last = Math.max(1, Math.ceil(total / pageSize));
  const page = Math.min(Math.max(1, asked), last);
  const from = (page - 1) * pageSize + 1;
  const to = Math.min(page * pageSize, total);
  // What holds the list says that it is empty.
  if (total === 0) return null;
  return (
    <nav className="part-box part-pagination" aria-label="Pages">
      {sizes && onSize && total > Math.min(...sizes) && (
        <Menu
          trigger={<button type="button">{pageSize} per page</button>}
          items={sizes.map((size) => ({
            label: `${size} per page`,
            checked: size === pageSize,
            onPress: () => onSize(size),
          }))}
        />
      )}
      <span aria-live="polite">
        {format.count(from)}–{format.count(to)} of {format.count(total)}
      </span>
      {last > 1 && (
        <>
          <IconButton
            icon="left"
            label="Page before"
            stays
            disabled={page <= 1}
            onClick={() => onChange(page - 1)}
          />
          <IconButton
            icon="right"
            label="Next page"
            stays
            disabled={page >= last}
            onClick={() => onChange(page + 1)}
          />
        </>
      )}
    </nav>
  );
}
